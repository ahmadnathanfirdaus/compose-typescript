import type { Content, DataTableBehavior, DataTableSelection, ElementAnimationSpec, LocalPaging, ModifierChain, ServerPaging, WithModifier } from "../../framework.ts";
import type { Look } from "../look/customize.ts";
import type { DataGridLabels } from "./grid-words.ts";

/** `header` is what lies behind the names of the columns, and `selected` the color that chosen rows have a tint of. */
export type DataGridColors = "container" | "content" | "border" | "header" | "selected";
/**
 * `main` is the box that scrolls, `columnHeaders` the row with the names of the columns, and `columnHeader` one of them. `groupRow` is above rows that
 * belong together, `summary` the row with the sums, and `panel` what the buttons of the toolbar open.
 */
export type DataGridParts = "toolbar" | "main" | "columnHeaders" | "columnHeader" | "row" | "cell" | "groupRow" | "summary" | "footerContainer" | "selectionBar" | "panel";
/** `shape` belongs to the whole grid, `textStyle` to its cells, and `contentPadding` is the room in every cell. */
export interface DataGridDefaults extends Look<DataGridColors, DataGridParts> {
  /** Buttons above the grid: for the columns, the filters, the file, and the search. Only those are there that have something to do. */
  showToolbar?: boolean;
  /** No list of columns, and nothing in it. */
  disableColumnSelector?: boolean;
  /** Leaves the choice between high and low rows out of that list. */
  disableDensitySelector?: boolean;
  /** No search in the toolbar. */
  disableQuickFilter?: boolean;
  /** No menu in the head of a column, which is for the order, for pinning, moving, grouping, and hiding it. Without it, heads cannot be dragged either. */
  disableColumnMenu?: boolean;
  /** In px, or "auto" for rows that get higher with a long text. Otherwise that ends with three dots. Default: 52, and 36 for compact ones */
  rowHeight?: number | "auto";
  /** Words for this grid alone. Those of the whole app come from `LocalDataTableLabels`, and the rest is in English. */
  labels?: Partial<DataGridLabels>;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { dataGrid: DataGridDefaults }
}

export interface DataGridProps<T> extends Omit<DataTableBehavior<T>, "pagination" | "labels">, WithModifier, DataGridDefaults {
  /** What the rows are, for screen readers. */
  caption: string;
  /** Also shows the caption, at the start of the toolbar. */
  showCaption?: boolean;
  /**
   * Local pages, or those of a server. With a server, sorting, searching, and filtering are up to it as well: rows are shown as they come,
   * and `onQueryChange` says what is wanted. Without it, all rows are below each other, and thousands of them are fine.
   */
  pagination?: Partial<LocalPaging> | (Omit<ServerPaging, "labels"> & Partial<Pick<ServerPaging, "labels">>);
  /** Something of your own in the toolbar, before its buttons. */
  toolbar?: Content;
  /** Buttons for the chosen rows, in a bar that opens with the first one. It also has what copies them and chooses the rows on other pages. */
  selectionActions?: (selection: DataTableSelection<T>) => void;
  /** Adds a button to the message of `failed`. */
  onRetry?: () => void;
  /** For one row. To change all of them, use `parts`. */
  rowModifier?: (row: T, state: { isSelected: boolean }) => ModifierChain | undefined;
  /** How groups, details, and the bar for chosen rows open. The speed of the theme by default. null switches it off. */
  animationSpec?: ElementAnimationSpec | null;
}
