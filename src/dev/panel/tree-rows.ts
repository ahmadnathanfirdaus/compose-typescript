import type { Group } from "../../runtime/composer.ts";
import { isShown, keyOf, nameOf, rootsOf, type Shown } from "./composables.ts";
import type { SourcePlaces } from "./source-places.ts";

export interface TreeRow {
  group: Group;
  depth: number;
  hasChildren: boolean;
  isOpen: boolean;
  /** Only there because something inside fits the filter. */
  isAround: boolean;
}
export interface TreeOptions {
  shown: Shown;
  filter: string;
  closed: WeakSet<Group>;
  /** Always shown, with whatever is hidden otherwise. */
  chosen: Group | null;
  places: SourcePlaces;
}

const PREVIEW = 40;
/** A text among the arguments says more about a composable than its name. */
export const previewOf = ({ args }: Group): string | null => {
  const [first] = args;
  const props = typeof first === "object" && first ? (first as Record<string, unknown>) : {};
  const text = [first, props.text, props.label, props.title].find((value) => typeof value === "string" && value.trim());
  if (typeof text !== "string") return null;
  return text.length > PREVIEW ? `${text.slice(0, PREVIEW)}…` : text;
};

/** The visible lines of the tree, from top to bottom. Runs through everything, so a tree of thousands has to be cheap per group. */
export const treeRows = ({ shown, filter, closed, chosen, places }: TreeOptions): TreeRow[] => {
  const wanted = filter.trim().toLowerCase();
  const fits = (g: Group): boolean => !wanted || [nameOf(g), keyOf(g), previewOf(g)].some((text) => text?.toLowerCase().includes(wanted));
  const rows: TreeRow[] = [];
  /** Tells whether something was added. */
  const visit = (g: Group, depth: number): boolean => {
    if (g.hidden) return false;
    const isRow = g === chosen || isShown(g, shown, places);
    let index = -1;
    let isAround = false;
    if (isRow) {
      isAround = !fits(g);
      index = rows.push({ group: g, depth, hasChildren: false, isOpen: true, isAround }) - 1;
    }
    // While looking for something, what was closed is open.
    const isClosed = isRow && !wanted && closed.has(g);
    const before = rows.length;
    let hasChildren = false;
    for (const child of g.children) {
      if (child.isSlot) continue;
      hasChildren = visit(child, isRow ? depth + 1 : depth) || hasChildren;
      if (isClosed && hasChildren) break;
    }
    if (!isRow) return hasChildren;
    if (isAround && !hasChildren) {
      rows.length = index;
      return false;
    }
    if (isClosed) rows.length = before;
    rows[index].hasChildren = hasChildren;
    rows[index].isOpen = !isClosed;
    return true;
  };
  for (const root of rootsOf()) visit(root, 0);
  return rows;
};
