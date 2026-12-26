import type { ElementAnimationSpec } from "../../animation/element-spec.ts";
import type { Attachment } from "../../host/types.ts";
import { flushSync, type Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { rememberSaveableStateHolder } from "../../saveable/state-holder.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { ToggleableState } from "../../style/modifier/selection.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { BranchAnimator } from "../../lazy/branch-animator.ts";
import { collectItems } from "../../lazy/lazy-items.ts";
import type { LazyConfig } from "../../lazy/lazy-layout.ts";
import { lazyAttachment } from "../../lazy/lazy-list.ts";
import { flowPlacer } from "../../lazy/lazy-placer.ts";
import { LazyRows } from "../../lazy/lazy-rows.ts";
import { announce } from "../text/live-region.ts";
import { RenameField } from "./rename-field.ts";
import { TreeChecks } from "./tree-checks.ts";
import { actionOf, TypeAhead } from "./tree-keys.ts";
import type { TreeLabels } from "./tree-labels.ts";
import { TreeMoves } from "./tree-moves.ts";
import { rowsOf, type TreeNode, type TreeRow } from "./tree-node.ts";
import { rememberTreeState, type LoadChildren, type TreeState } from "./tree-state.ts";

export interface TreeNodeState {
  /** 1 at the top. */
  level: number;
  isBranch: boolean;
  isExpanded: boolean;
  isSelected: boolean;
  /** undefined for a tree without checkboxes. */
  checked: ToggleableState | undefined;
  isEnabled: boolean;
  /** Its children are on their way. */
  isLoading: boolean;
  hasFailed: boolean;
  /** Draw `nameField` in the place of the name. */
  isRenaming: boolean;
  /** Something is held above it that would land in it. */
  isDropTarget: boolean;
  /** Waits for Ctrl+V somewhere else. */
  isCut: boolean;
}

/** What a tree can do, whatever it looks like. */
export interface TreeBehavior<T> {
  /** What is at the top. Each node has an `id`, a `label`, and `children` if it is a branch. */
  nodes: readonly TreeNode<T>[];
  /** What is in the tree, for screen readers. */
  label: string;
  /** From rememberTreeState(), to open and close branches from code. */
  state?: TreeState<T>;
  /** Ids of what is chosen. */
  selected?: readonly string[];
  /** Runs with the ids that are chosen after a press. */
  onSelectedChange?: (ids: string[]) => void;
  /** "multiple" takes Shift, Ctrl, and Command into account, with the mouse and from the keyboard. */
  selectionMode?: "single" | "multiple";
  /**
   * Gives every node a checkbox. A branch in this list stands for everything in it, so the list stays short. checkedLeaves() turns it
   * into the single files.
   */
  checked?: readonly string[];
  /** Runs with the ids that have a check mark after a press. */
  onCheckedChange?: (ids: string[]) => void;
  /** Enter and a double click, and a single click when nothing can be chosen. */
  onOpen?: (node: TreeNode<T>) => void;
  /** Gets the children of a node with `isBranch` when it is opened for the first time. */
  loadChildren?: LoadChildren<T>;
  /** Makes F2 and state.startRename() put a field in the place of the name. Not called for an empty name or the same one. */
  onRename?: (node: TreeNode<T>, name: string) => void;
  /** Lets people move nodes into other branches, by dragging and with Ctrl+X and Ctrl+V. `target` is null for the top. */
  onMove?: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => void;
  /** false where nodes cannot land. A branch can never land in itself. */
  canMove?: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => boolean;
  /** Pressing a branch opens and closes it. On by default, unless several can be chosen or there are checkboxes. */
  expandOnClick?: boolean;
  /** "page" scrolls with whatever is around the tree. "self" makes it a box of its own, which needs a height. */
  scroll?: "page" | "self";
  /** Up to this many rows, all of them stay on the page, and exported HTML holds that many. 100 by default. */
  lazyFrom?: number;
  /** How branches open and close, tween(200) by default. null switches the animation off. */
  animationSpec?: ElementAnimationSpec | null;
}

export interface BasicTreeViewProps<T> extends TreeBehavior<T>, WithModifier {
  labels: TreeLabels;
  /** For every row. */
  rowModifier?: (node: TreeNode<T>, state: TreeNodeState) => ModifierChain;
  /** Follows the pointer while something is moved. A copy of the row by default. */
  dragPreview?: (nodes: readonly TreeNode<T>[]) => void;
  /** For the field in which a name is changed. */
  nameFieldModifier?: ModifierChain;
}

/** For the part of a row that opens and closes the branch when it is pressed, and nothing more. */
export const treeToggle = Modifier.attrs({ "data-k-tree-toggle": "", "aria-hidden": "true" });
/** For the part of a row that is a checkbox. The row itself tells screen readers whether it is on. */
export const treeCheck = Modifier.attrs({ "data-k-tree-check": "", "aria-hidden": "true" });

const CONTROLS = "a[href],button,input,select,textarea,summary,[contenteditable]";
const ROW = "[role=treeitem]";
const LIST = Modifier.css({ display: "flex", "flex-direction": "column", margin: "0", padding: "0", "list-style": "none", outline: "none", "min-width": "0", position: "relative" });
const NO_ROLE = Modifier.attr("role", "none");
const DEFAULT_LAZY_FROM = 100;

/** Everything the rows and the listeners of a tree share. */
class TreeController<T> {
  readonly typeAhead = new TypeAhead();
  readonly moves: TreeMoves<T>;
  /** Branches slide open, and closed again. */
  readonly motion = new BranchAnimator(() => this.read().p.animationSpec);
  list: HTMLElement | null = null;
  /** The last row that had the focus. */
  private focused: string | null = null;
  /** Where choosing several with Shift starts. */
  private anchor: string | null = null;

  constructor(readonly read: () => { p: BasicTreeViewProps<T>; state: TreeState<T>; rows: readonly TreeRow<T>[]; checks: TreeChecks<T> | null }) {
    this.moves = new TreeMoves(() => {
      const { p, state } = read();
      return {
        index: () => state.index, canMove: p.canMove, onMove: (nodes, target) => p.onMove?.(nodes, target), expand: (id) => state.expand(id), selected: () => p.selected ?? [], preview: p.dragPreview,
        onMoved: (nodes, target) => this.say(p.labels.moved(nodes.map(({ label }) => label), target?.label ?? null)),
      };
    });
  }

  say(words: string): void { if (this.list) announce(this.list, words, "polite"); }
  private indexOf(id: string | null): number { return this.read().rows.findIndex(({ node }) => node.id === id); }
  private rowElement(index: number): HTMLElement | null {
    return this.read().state.listState.layout.elementAt(index)?.querySelector<HTMLElement>(ROW) ?? null;
  }

  readonly goTo = (id: string): void => {
    // Before anything is taken away that has it now, such as the field for a name.
    const hasFocus = this.list?.contains(document.activeElement);
    flushSync();
    const at = this.indexOf(id);
    if (at < 0) return;
    const { list } = this;
    this.focused = id;
    // Whoever goes somewhere needs everything in its place.
    this.motion.finish();
    if (!list) return this.read().state.listState.scrollToItem(at);
    if (hasFocus) this.focus(at);
    else this.rowElement(at)?.scrollIntoView?.({ block: "nearest" });
  };
  focus(index: number): void {
    this.motion.finish();
    const row = this.rowElement(index);
    if (!row) return;
    row.focus({ preventScroll: true });
    row.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }
  /** The tree is one stop for the Tab key: the list itself, which hands the focus on to a row. */
  private enter(): void {
    const { rows, p } = this.read();
    const chosen = p.selected?.[0] ?? null;
    const at = [this.focused, chosen].map((id) => this.indexOf(id)).find((i) => i >= 0) ?? 0;
    if (rows.length) this.focus(at);
  }

  // What rows do

  toggleCheck(row: TreeRow<T>): void {
    const { p, checks } = this.read();
    if (row.node.enabled !== false && checks) p.onCheckedChange?.(checks.toggled(row.node.id));
  }
  private select(ids: readonly string[]): void { this.read().p.onSelectedChange?.([...ids]); }
  private range(from: string | null, to: number): string[] {
    const { rows } = this.read();
    const start = Math.max(0, this.indexOf(from));
    return rows.slice(Math.min(start, to), Math.max(start, to) + 1).filter(({ node }) => node.enabled !== false).map(({ node }) => node.id);
  }
  /** `how`: "add" is Ctrl or Command, "range" is Shift. */
  private choose(at: number, how: "only" | "add" | "range"): void {
    const { p, rows } = this.read();
    const { id, enabled } = rows[at].node;
    if (!p.selected || enabled === false) return;
    if (p.selectionMode !== "multiple" || how === "only") {
      this.anchor = id;
      return this.select([id]);
    }
    if (how === "range") return this.select(this.range(this.anchor ?? this.focused, at));
    this.anchor = id;
    this.select(p.selected.includes(id) ? p.selected.filter((one) => one !== id) : [...p.selected, id]);
  }

  private readonly onClick = (e: MouseEvent): void => {
    const target = e.target as Element;
    const element = target.closest<HTMLElement>(ROW);
    const { rows, p, state, checks } = this.read();
    const at = element ? this.indexOf(element.dataset.kNode!) : -1;
    const row = rows[at];
    if (!row || e.defaultPrevented) return;
    const control = target.closest(CONTROLS);
    if (control && element!.contains(control)) return;
    const { node } = row;
    if (target.closest("[data-k-tree-toggle]") && row.isBranch) return state.toggle(node.id);
    if (target.closest("[data-k-tree-check]")) return this.toggleCheck(row);
    if (node.enabled === false) return;
    const how = e.shiftKey ? "range" : e.ctrlKey || e.metaKey ? "add" : "only";
    if (p.selected) this.choose(at, how);
    else if (checks) return this.toggleCheck(row);
    const expands = p.expandOnClick ?? (p.selectionMode !== "multiple" && !checks);
    if (row.isBranch && expands && how === "only") state.toggle(node.id);
    else if (!p.selected && !row.isBranch) p.onOpen?.(node);
  };
  private readonly onDoubleClick = (e: MouseEvent): void => {
    const target = e.target as Element;
    const element = target.closest<HTMLElement>(ROW);
    const { rows, p } = this.read();
    const row = rows[element ? this.indexOf(element.dataset.kNode!) : -1];
    if (row && p.selected && row.node.enabled !== false && !target.closest(`${CONTROLS},[data-k-tree-toggle],[data-k-tree-check]`)) p.onOpen?.(row.node);
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const element = e.target as HTMLElement;
    // Fields and buttons in a row keep their keys.
    if (!element.matches(ROW) || e.defaultPrevented || e.isComposing) return;
    const { rows, p, state, checks } = this.read();
    const at = this.indexOf(element.dataset.kNode!);
    const row = rows[at];
    const action = actionOf(e, { rows, at, isMirrored: getComputedStyle(element).direction === "rtl", typeAhead: this.typeAhead });
    // Dragging has a use for Space too, and that would come next.
    if (e.key === " " && p.onMove) e.stopPropagation();
    if (!action || !row) return;
    const { node } = row;
    const isOff = node.enabled === false;
    const act: Record<Exclude<typeof action.kind, "go">, (() => unknown) | false | undefined> = {
      expand: () => state.expand(node.id),
      collapse: () => state.collapse(node.id),
      expandSiblings: () => state.expand(...rows.filter((other) => other.parent === row.parent && other.isBranch).map((other) => other.node.id)),
      toggle: !isOff && (() => (checks ? this.toggleCheck(row) : this.choose(at, "add"))),
      press: !isOff && (() => {
        if (p.onOpen && (!row.isBranch || p.selected)) p.onOpen(node);
        else if (row.isBranch) state.toggle(node.id);
        else if (p.selected) this.choose(at, "only");
        else if (checks) this.toggleCheck(row);
      }),
      selectAll: p.selected && p.selectionMode === "multiple" ? () => this.select(this.range(rows[0].node.id, rows.length - 1)) : undefined,
      rename: p.onRename && !isOff && (() => state.startRename(node.id)),
      cut: p.onMove && !isOff && (() => this.say(p.labels.cut(this.moves.cut(node.id).map(({ label }) => label)))),
      paste: p.onMove && this.moves.hasCut && (() => {
        this.moves.paste(row);
        flushSync();
        // The rows have moved, and the focus stays on the one it was on.
        this.focus(this.indexOf(node.id));
      }),
    };
    if (action.kind !== "go") {
      const run = act[action.kind];
      if (!run) return;
      e.preventDefault();
      run();
      return;
    }
    e.preventDefault();
    if (action.extend && p.selectionMode === "multiple" && p.selected) {
      this.anchor ??= node.id;
      this.choose(action.to, "range");
      flushSync();
    }
    this.focus(action.to);
  };

  readonly attachment: Attachment = {
    name: "tree", key: this, value: null,
    setup: (list) => {
      const controller = new AbortController();
      const { signal } = controller;
      this.list = list;
      list.addEventListener("click", this.onClick, { signal });
      list.addEventListener("dblclick", this.onDoubleClick, { signal });
      list.addEventListener("keydown", this.onKeyDown, { signal, capture: true });
      list.addEventListener("focusin", (e) => {
        if (e.target === list) return this.enter();
        this.focused = (e.target as Element).closest<HTMLElement>(ROW)?.dataset.kNode ?? this.focused;
        list.tabIndex = -1;
      }, { signal });
      list.addEventListener("focusout", (e) => { if (!list.contains(e.relatedTarget as Node | null)) list.tabIndex = 0; }, { signal });
      if (list.contains(document.activeElement)) list.tabIndex = -1;
      return () => {
        controller.abort();
        this.list = null;
      };
    },
  };
}

/**
 * Things inside of things: files and folders, chapters, departments. `content` draws one of them, wherever it is in the tree.
 *
 * - Only the rows near the screen are on the page, so thousands of them are fine.
 * - The keyboard is that of the ARIA tree pattern: arrows, Home, End, typing a name, and * to open everything next to a branch.
 */
export const BasicTreeView = <T>(p: BasicTreeViewProps<T>, content: (node: TreeNode<T>, state: TreeNodeState, nameField: Content) => void): void => {
  const own = rememberTreeState<T>();
  const state = p.state ?? own;
  const { nodes, checked, scroll = "page", labels, lazyFrom = DEFAULT_LAZY_FROM } = p;
  const context = { p, content, state, rows: [] as readonly TreeRow<T>[], checks: null as TreeChecks<T> | null };
  const latest = rememberUpdatedState(context);
  const tree = remember(state, () => new TreeController<T>(() => latest.value));
  state.belongTo({
    nodes, load: p.loadChildren, goTo: tree.goTo,
    onLoaded: (node, failed) => tree.say(failed ? labels.failed(node.label) : labels.loaded(node.label, state.childrenOf(node)?.length ?? 0)),
  });
  const { index, expanded } = state;
  const rows = remember(index, expanded.join("\n"), () => rowsOf(nodes, (id) => state.isExpanded(id), state.childrenOf));
  context.rows = rows;
  context.checks = remember(index, checked?.join("\n"), () => (checked ? new TreeChecks(index, checked) : null));

  const holder = rememberSaveableStateHolder();
  const { layout } = state.listState;
  const items = remember(rows, () => collectItems((list) => list.items(rows, { key: ({ node }) => node.id }, (row) => TreeRowItem(row, tree, latest))));
  const config: LazyConfig = { items, placer: flowPlacer, axis: "vertical", isBoxed: scroll === "self", initialCount: lazyFrom, minimum: lazyFrom, keepAll: false, isQuietWhenShort: true, animator: tree.motion };
  const list = LIST.attrs({ role: "tree", "aria-label": p.label, "aria-multiselectable": p.selected && p.selectionMode === "multiple" ? "true" : undefined, tabindex: 0, "data-k-tree-target": p.onMove && tree.moves.isOver(null) ? "" : undefined })
    .css(rows.length > lazyFrom ? { "overflow-anchor": "none" } : {}).attach(lazyAttachment(layout)).attach(tree.attachment).then(p.onMove && tree.moves.top());
  const draw = () => LazyRows({ layout, config, holder, itemModifier: NO_ROLE, setSize: null });
  DisposableEffect(state, () => {
    state.loadMissing();
    return () => state.stopAll();
  });

  if (scroll === "page") return Element("ul", { modifier: list.then(p.modifier) }, draw);
  Element("div", { modifier: BOX.then(p.modifier) }, () => Element("ul", { modifier: list }, draw));
};
const BOX = Modifier.css({ "overflow-y": "auto", "overscroll-behavior": "contain", position: "relative" });

interface RowContext<T> {
  p: BasicTreeViewProps<T>;
  content: (node: TreeNode<T>, state: TreeNodeState, nameField: Content) => void;
  state: TreeState<T>;
  checks: TreeChecks<T> | null;
}
const TreeRowItem = <T>(row: TreeRow<T>, tree: TreeController<T>, latest: { value: RowContext<T> }): void => {
  const { p, content, state, checks } = latest.value;
  const { node } = row;
  const isEnabled = node.enabled !== false;
  const status = state.statusOf(node.id);
  const drawn: TreeNodeState = {
    level: row.level, isBranch: row.isBranch, isExpanded: row.isExpanded, isSelected: p.selected?.includes(node.id) ?? false, checked: checks?.stateOf(node.id), isEnabled,
    isLoading: status === "loading", hasFailed: status === "failed", isRenaming: p.onRename !== undefined && state.renamingId === node.id,
    isDropTarget: p.onMove !== undefined && row.isBranch && tree.moves.isOver(node.id), isCut: p.onMove !== undefined && tree.moves.isCut(node.id),
  };
  const { isRenaming } = drawn;
  const nameField = () => RenameField({
    value: node.label, label: p.labels.rename(node.label), modifier: p.nameFieldModifier,
    onDone: (name, byKey) => {
      state.endRename();
      if (name !== null) p.onRename?.(node, name);
      if (byKey) tree.goTo(node.id);
    },
  });
  const moves = p.onMove ? tree.moves.modifierFor(row, isEnabled && !isRenaming) : undefined;
  Element("div", {
    modifier: Modifier.then(moves).then(p.rowModifier?.(node, drawn)),
    attrs: {
      role: "treeitem", tabindex: -1, "data-k-node": node.id, "aria-level": row.level, "aria-posinset": row.position, "aria-setsize": row.size,
      "aria-expanded": row.isBranch ? String(row.isExpanded) : null, "aria-selected": p.selected ? String(drawn.isSelected) : null,
      "aria-checked": drawn.checked ? { on: "true", off: "false", indeterminate: "mixed" }[drawn.checked] : null,
      "aria-disabled": isEnabled ? null : "true", "aria-busy": drawn.isLoading ? "true" : null,
    },
  }, () => content(node, drawn, nameField));
};
