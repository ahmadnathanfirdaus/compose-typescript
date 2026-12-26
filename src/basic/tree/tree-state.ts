import { LazyListState, rememberLazyListState } from "../../lazy/lazy-list-state.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { rememberSaveable } from "../../saveable/remember-saveable.ts";
import { ADOPT, type Saver } from "../../saveable/saver.ts";
import { TreeIndex, type ChildrenOf, type TreeNode } from "./tree-node.ts";

export type LoadChildren<T> = (node: TreeNode<T>, signal: AbortSignal) => Promise<readonly TreeNode<T>[]>;
export type BranchStatus = "ready" | "loading" | "failed";

/** What a TreeState needs from the tree it belongs to. */
interface Tree<T> {
  nodes: readonly TreeNode<T>[];
  load?: LoadChildren<T>;
  onLoaded?: (node: TreeNode<T>, failed: boolean) => void;
  /** Goes to a node that can be seen. */
  goTo?: (id: string) => void;
}

const without = (set: ReadonlySet<string>, ids: readonly string[]): ReadonlySet<string> => new Set([...set].filter((id) => !ids.includes(id)));

/** Which branches are open, what was loaded into them, and which name is being changed. Create it with rememberTreeState(). */
export class TreeState<T = unknown> {
  private readonly open;
  private readonly loaded = mutableStateOf<ReadonlyMap<string, readonly TreeNode<T>[]>>(new Map());
  private readonly status = mutableStateOf<ReadonlyMap<string, BranchStatus>>(new Map());
  private readonly renaming = mutableStateOf<string | null>(null);
  private readonly requests = new Map<string, AbortController>();
  private tree: Tree<T> = { nodes: [] };
  private known: { nodes: unknown; loaded: unknown; index: TreeIndex<T> } | null = null;

  constructor(expanded: readonly string[] = [], /** Where the list is, for scrolling to a place. */ readonly listState: LazyListState = new LazyListState()) {
    this.open = mutableStateOf<ReadonlySet<string>>(new Set(expanded));
  }

  /** Ids of everything that is open, also of branches inside one that is closed. */
  get expanded(): string[] { return [...this.open.value]; }
  isExpanded(id: string): boolean { return this.open.value.has(id); }
  statusOf(id: string): BranchStatus { return this.status.value.get(id) ?? "ready"; }
  /** The node whose name is being changed. */
  get renamingId(): string | null { return this.renaming.value; }
  readonly childrenOf: ChildrenOf<T> = (node) => node.children ?? this.loaded.value.get(node.id);

  expand(...ids: string[]): void {
    this.open.value = new Set([...this.open.value, ...ids]);
    for (const id of ids) this.loadInto(id);
  }
  collapse(...ids: string[]): void {
    this.open.value = without(this.open.value, ids);
    for (const id of ids) this.stopLoading(id);
  }
  toggle(id: string): void {
    if (this.isExpanded(id)) this.collapse(id);
    else this.expand(id);
  }
  /** Everything that is known already. What still has to be loaded stays closed. */
  expandAll(): void { this.open.value = new Set(this.index.branches.filter((id) => this.childrenOf(this.index.node(id)!) !== undefined)); }
  collapseAll(): void { this.collapse(...this.expanded); }
  /** Opens all branches around a node and scrolls to it. false when it is not known. */
  reveal(id: string): boolean {
    if (!this.index.node(id)) return false;
    this.expand(...this.index.above(id));
    this.tree.goTo?.(id);
    return true;
  }
  /** Loads the children again, e.g. after a change on the server. */
  reload(id: string): void {
    const next = new Map(this.loaded.value);
    next.delete(id);
    this.loaded.value = next;
    if (this.isExpanded(id)) this.loadInto(id);
  }
  /** Puts a field in the place of the name. Needs `onRename`. */
  startRename(id: string): void { this.renaming.value = id; }
  /** Internal. */
  endRename(): void { this.renaming.value = null; }

  /** Internal: all nodes that are known. Made anew when they change. */
  get index(): TreeIndex<T> {
    const [nodes, loaded] = [this.tree.nodes, this.loaded.value];
    if (this.known?.nodes !== nodes || this.known.loaded !== loaded) this.known = { nodes, loaded, index: new TreeIndex(nodes, this.childrenOf) };
    return this.known.index;
  }
  /** Internal: called by the tree while composing. */
  belongTo(tree: Tree<T>): void { this.tree = tree; }
  /** Internal: for branches that are open from the start. */
  loadMissing(): void { for (const id of this.expanded) this.loadInto(id); }
  /** Internal. */
  stopAll(): void { for (const id of [...this.requests.keys()]) this.stopLoading(id); }

  private setStatus(id: string, status: BranchStatus): void {
    if (this.statusOf(id) !== status) this.status.value = new Map([...this.status.value, [id, status]]);
  }
  private stopLoading(id: string): void {
    const request = this.requests.get(id);
    if (!request) return;
    request.abort();
    this.requests.delete(id);
    this.setStatus(id, "ready");
  }
  private loadInto(id: string): void {
    const { load, onLoaded } = this.tree;
    const node = this.index.node(id);
    if (!load || !node || this.childrenOf(node) || !node.isBranch || this.requests.has(id)) return;
    const request = new AbortController();
    this.requests.set(id, request);
    this.setStatus(id, "loading");
    const end = (failed: boolean) => {
      this.requests.delete(id);
      this.setStatus(id, failed ? "failed" : "ready");
      onLoaded?.(node, failed);
    };
    // Also when load() fails before it returns a promise.
    void (async () => load(node, request.signal))().then((children) => {
      if (request.signal.aborted) return;
      this.loaded.value = new Map([...this.loaded.value, [id, children]]);
      end(false);
    }, () => {
      if (request.signal.aborted) return;
      // Closed again, so opening it once more is the way to try again.
      this.open.value = without(this.open.value, [id]);
      end(true);
    });
  }

  private saved: string[] | null = null;
  /** Internal, for the saver. */
  static restored(expanded: string[]): TreeState {
    const state = new TreeState(expanded);
    state.saved = expanded;
    return state;
  }
  [ADOPT](restored: TreeState<T>): void {
    if (!restored.saved) return;
    this.open.value = new Set(restored.saved);
    this.loadMissing();
  }
}

const saver: Saver<TreeState<any>, string[]> = { save: (state) => state.expanded, restore: (saved) => TreeState.restored(saved) };

export interface TreeStateOptions {
  /** Ids of branches that are open at first. */
  initiallyExpanded?: readonly string[];
}
/** What is open comes back with the back button and after a reload. */
export const rememberTreeState = <T = unknown>({ initiallyExpanded }: TreeStateOptions = {}): TreeState<T> => {
  const listState = rememberLazyListState();
  return rememberSaveable(() => new TreeState<T>(initiallyExpanded, listState), { saver });
};
