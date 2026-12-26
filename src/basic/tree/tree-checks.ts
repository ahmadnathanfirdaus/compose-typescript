import type { ToggleableState } from "../../style/modifier/selection.ts";
import { TreeIndex, type ChildrenOf, type TreeNode } from "./tree-node.ts";

/**
 * Checkboxes of a tree, where a branch stands for everything in it. What is on is a short list of ids: one branch in place of all of its
 * children. So it also works for a branch whose children are not there yet, and for thousands of them.
 */
export class TreeChecks<T> {
  private readonly on: ReadonlySet<string>;
  /** Something inside of these is on. */
  private readonly partly = new Set<string>();

  constructor(private readonly index: TreeIndex<T>, checked: readonly string[]) {
    this.on = new Set(checked);
    for (const id of checked) for (const above of index.above(id)) this.partly.add(above);
  }

  stateOf(id: string): ToggleableState {
    if (this.on.has(id) || this.index.above(id).some((above) => this.on.has(above))) return "on";
    return this.partly.has(id) ? "indeterminate" : "off";
  }

  /** The list after a click on this one. Nodes that are switched off stay as they are. */
  toggled(id: string): string[] {
    if (this.stateOf(id) === "on") return this.with(id, false);
    const next = this.with(id, true);
    // Everything that can be on is on already, and the rest is switched off.
    return this.isSame(next) ? this.with(id, false) : next;
  }
  private isSame(next: readonly string[]): boolean { return next.length === this.on.size && next.every((id) => this.on.has(id)); }

  private with(target: string, isOn: boolean): string[] {
    const { index, on } = this;
    const out: string[] = [];
    /** true when this node and all in it are on. Then the node above decides which id says so. */
    const visit = (node: TreeNode<T>, wasOn: boolean, isMeant: boolean): boolean => {
      const before = wasOn || on.has(node.id);
      const meant = (isMeant || node.id === target) && node.enabled !== false;
      const children = index.childrenOf(node);
      if (!children?.length) return meant ? isOn : before;
      const start = out.length;
      let all = true;
      for (const child of children) {
        if (visit(child, before, meant)) out.push(child.id);
        else all = false;
      }
      if (all) out.length = start;
      return all;
    };
    for (const root of index.roots) if (visit(root, false, false)) out.push(root.id);
    // Those that are not loaded yet are still on.
    return [...out, ...[...on].filter((id) => !index.node(id))];
  }
}

/** Everything without children that is on, for a list of files instead of a list of folders. */
export const checkedLeaves = <T>(nodes: readonly TreeNode<T>[], checked: readonly string[], childrenOf?: ChildrenOf<T>): TreeNode<T>[] => {
  const on = new Set(checked);
  const leaves: TreeNode<T>[] = [];
  const children = childrenOf ?? ((node: TreeNode<T>) => node.children);
  const visit = (node: TreeNode<T>, isOn: boolean) => {
    const now = isOn || on.has(node.id);
    const inside = children(node);
    if (inside) for (const child of inside) visit(child, now);
    else if (now) leaves.push(node);
  };
  for (const node of nodes) visit(node, false);
  return leaves;
};
