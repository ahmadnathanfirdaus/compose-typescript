import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import { dragAndDropSource } from "../../foundation/gesture/drag/drag-and-drop-source.ts";
import { dragAndDropTarget } from "../../foundation/gesture/drag/drag-and-drop-target.ts";
import { dragKind } from "../../foundation/gesture/drag/drag-kind.ts";
import type { TreeIndex, TreeNode, TreeRow } from "./tree-node.ts";

/** ms above a closed branch until it opens. */
const OPEN_AFTER = 650;
/** For the top of the tree, which has no id. */
const TOP = "";

export interface TreeMovesOptions<T> {
  index: () => TreeIndex<T>;
  canMove?: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => boolean;
  onMove: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => void;
  /** Read aloud after a move, or after something was cut. */
  onMoved: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => void;
  expand: (id: string) => void;
  selected: () => readonly string[];
  preview?: (nodes: readonly TreeNode<T>[]) => void;
}

/** Moving nodes into other branches: by dragging, and with Ctrl+X and Ctrl+V. */
export class TreeMoves<T> {
  private readonly kind = dragKind<readonly string[]>("tree node");
  private readonly over = mutableStateOf<string | null>(null);
  private readonly taken = mutableStateOf<readonly string[]>([]);
  private dragged: readonly string[] = [];
  /** Where in the row it was picked up, so the preview is next to the pointer. */
  private grabbed = { x: 0, y: 0 };
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly read: () => TreeMovesOptions<T>) {}

  /** Something would land in this branch now. */
  isOver(id: string | null): boolean { return this.over.value === (id ?? TOP); }
  isCut(id: string): boolean { return this.taken.value.includes(id); }
  get hasCut(): boolean { return this.taken.value.length > 0; }

  /** All that are chosen when this one is, without those that are inside another one. */
  group(id: string): string[] {
    const { selected, index } = this.read();
    const chosen = selected();
    if (!chosen.includes(id)) return [id];
    return chosen.filter((one) => index().node(one) && !index().above(one).some((above) => chosen.includes(above)));
  }
  cut(id: string): TreeNode<T>[] {
    this.taken.value = this.group(id);
    return this.nodes(this.taken.value);
  }
  forget(): void { this.taken.value = []; }
  paste(row: TreeRow<T>): boolean {
    const ids = this.taken.value;
    if (!this.move(ids, this.branchAt(row))) return false;
    this.forget();
    return true;
  }

  private nodes(ids: readonly string[]): TreeNode<T>[] { return ids.map((id) => this.read().index().node(id)).filter((node) => node !== undefined); }
  /** Something on a file lands next to it. */
  private branchAt(row: TreeRow<T>): string | null { return row.isBranch ? row.node.id : (row.parent?.node.id ?? null); }

  private allows(ids: readonly string[], target: string | null): boolean {
    const { index, canMove } = this.read();
    const tree = index();
    const nodes = this.nodes(ids);
    if (!nodes.length || (target !== null && tree.node(target)?.enabled === false)) return false;
    // Not into itself, and not to where it is.
    if (target !== null && ids.some((id) => id === target || tree.isInside(target, id))) return false;
    if (ids.every((id) => tree.parentOf(id) === target)) return false;
    return canMove?.(nodes, target === null ? null : tree.node(target)!) ?? true;
  }
  private move(ids: readonly string[], target: string | null): boolean {
    if (!this.allows(ids, target)) return false;
    const { index, onMove, onMoved } = this.read();
    const nodes = this.nodes(ids);
    const to = target === null ? null : index().node(target)!;
    onMove(nodes, to);
    onMoved(nodes, to);
    return true;
  }

  private enter(target: string | null, opens: boolean): void {
    clearTimeout(this.timer);
    this.over.value = this.allows(this.dragged, target) ? (target ?? TOP) : null;
    if (opens && target !== null) this.timer = setTimeout(() => this.read().expand(target), OPEN_AFTER);
  }
  private leave(): void {
    clearTimeout(this.timer);
    this.over.value = null;
  }

  /** For a row: it can be picked up, and takes what is dropped on it. */
  modifierFor(row: TreeRow<T>, isMovable: boolean): ModifierChain {
    const { id, label } = row.node;
    const target = this.branchAt(row);
    const { preview } = this.read();
    const source = dragAndDropSource<readonly string[]>({
      kind: this.kind, data: [id], label, enabled: isMovable,
      preview: preview && (() => {
        Element("div", { modifier: Modifier.css({ width: "max-content" }).style({ translate: `${this.grabbed.x + 14}px ${this.grabbed.y + 8}px` }) }, () => preview(this.nodes(this.group(id))));
      }),
      onDragStarted: () => { this.dragged = this.group(id); },
      onDragEnded: () => this.leave(),
    });
    return Modifier.then(source).css({ cursor: "" }).on("pointerdown", (e: PointerEvent) => {
      const { left, top } = (e.currentTarget as Element).getBoundingClientRect();
      this.grabbed = { x: e.clientX - left, y: e.clientY - top };
    }).then(dragAndDropTarget({
      accepts: this.kind, label,
      onEntered: () => this.enter(target, row.isBranch && !row.isExpanded), onExited: () => this.leave(),
      onDrop: () => this.move(this.dragged, target),
    }));
  }
  /** For the room below the rows. */
  top(): ModifierChain {
    return dragAndDropTarget({ accepts: this.kind, onEntered: () => this.enter(null, false), onExited: () => this.leave(), onDrop: () => this.move(this.dragged, null) });
  }
}
