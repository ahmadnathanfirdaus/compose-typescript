export interface TreeNode<T = unknown> {
  /** Unique in the whole tree. */
  id: string;
  /** What it is called. Typing its first letters goes there. */
  label: string;
  /** Whatever is in it. An empty list is a folder with nothing inside. */
  children?: readonly TreeNode<T>[];
  /** There is something in it that is only loaded once it is opened: see `loadChildren`. */
  isBranch?: boolean;
  enabled?: boolean;
  /** Anything that is needed to draw it, or when it is chosen. */
  data?: T;
}

/** The children as far as they are known, also those that were loaded later. */
export type ChildrenOf<T> = (node: TreeNode<T>) => readonly TreeNode<T>[] | undefined;
const given = <T>(node: TreeNode<T>) => node.children;

/** One line of a tree that is on the screen. */
export interface TreeRow<T> {
  node: TreeNode<T>;
  /** 1 at the top. */
  level: number;
  /** Among the nodes with the same parent, from 1, and how many those are. */
  position: number;
  size: number;
  parent: TreeRow<T> | null;
  isBranch: boolean;
  isExpanded: boolean;
}

export const isBranch = <T>(node: TreeNode<T>, childrenOf: ChildrenOf<T> = given): boolean => node.isBranch ?? childrenOf(node) !== undefined;

/** What can be seen, from top to bottom: everything whose parents are open. */
export const rowsOf = <T>(nodes: readonly TreeNode<T>[], isOpen: (id: string) => boolean, childrenOf: ChildrenOf<T> = given): TreeRow<T>[] => {
  const rows: TreeRow<T>[] = [];
  const add = (list: readonly TreeNode<T>[], parent: TreeRow<T> | null) => {
    list.forEach((node, i) => {
      const branch = isBranch(node, childrenOf);
      const row: TreeRow<T> = { node, parent, level: parent ? parent.level + 1 : 1, position: i + 1, size: list.length, isBranch: branch, isExpanded: branch && isOpen(node.id) };
      rows.push(row);
      if (row.isExpanded) add(childrenOf(node) ?? [], row);
    });
  };
  add(nodes, null);
  return rows;
};

/** Where every known node is, whether it can be seen or not. */
export class TreeIndex<T> {
  private readonly places = new Map<string, { node: TreeNode<T>; parent: string | null }>();

  constructor(readonly roots: readonly TreeNode<T>[], readonly childrenOf: ChildrenOf<T> = given) {
    const add = (list: readonly TreeNode<T>[], parent: string | null) => {
      for (const node of list) {
        if (import.meta.env.DEV && this.places.has(node.id)) throw new Error(`TreeView: the id "${node.id}" is used twice. Every node needs an id of its own.`);
        this.places.set(node.id, { node, parent });
        add(childrenOf(node) ?? [], node.id);
      }
    };
    add(roots, null);
  }

  node(id: string): TreeNode<T> | undefined { return this.places.get(id)?.node; }
  parentOf(id: string): string | null { return this.places.get(id)?.parent ?? null; }
  /** From the parent up to the top. */
  above(id: string): string[] {
    const ids: string[] = [];
    for (let parent = this.parentOf(id); parent !== null; parent = this.parentOf(parent)) ids.push(parent);
    return ids;
  }
  isInside(id: string, ancestor: string): boolean { return this.above(id).includes(ancestor); }
  get branches(): string[] { return [...this.places.values()].filter(({ node }) => isBranch(node, this.childrenOf)).map(({ node }) => node.id); }
}
