import type { Content, ModifierChain, SortOrder, LazyItemKey, Size, WithModifier } from "../../framework.ts";
import type { Animated } from "../overlay/theme-speed.ts";
import type { Look } from "../look/customize.ts";
import type { TableColors, TableParts } from "../table/table.ts";
import type { PaginationLabels, PaginationProps } from "../paging/pagination.ts";
import type { Option } from "../form/choice.ts";
import type { DataTableState } from "./data-table-state.ts";
import type { DataTableLabels } from "./data-table-labels.ts";

/** `selected` is the color of chosen rows, and `indicator` their mark and that of a width that is being changed. */
export type DataTableColors = TableColors | "selected" | "indicator";
/** `frame` is the plate that scrolls, `head` the row with the names of the columns, `group` the row above rows that belong together, and `filters` the panel with the fields. */
export type DataTableParts = TableParts | "sortButton" | "footer" | "toolbar" | "group" | "filters" | "selectionBar" | "pagination";
/** `shape`, `textStyle`, and `colors` are for the frame, and `contentPadding` for every cell. */
export interface DataTableLook extends Look<DataTableColors, DataTableParts> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { dataTable: DataTableLook }
}

/** What a column holds, for sorting, searching, filters, and files. */
export type CellValue = string | number | boolean | Date | null | undefined;

export interface NumberRange {
  min?: number;
  max?: number;
}
export type ColumnFilter<T> =
  /** Contains these words. */
  | { type: "text" }
  /** Any of the chosen values. */
  | { type: "choice"; options: readonly Option[] }
  | { type: "range" }
  /** Yes, no, or both. The words are in the labels unless they are given here. */
  | { type: "boolean"; yes?: string; no?: string }
  /** Your own field. Its value has to survive JSON; undefined means that nothing is filtered. */
  | { type: "custom"; content: (value: unknown, onChange: (value: unknown) => void) => void; matches: (row: T, value: unknown) => boolean };

export interface DataColumn<T> {
  /** Name for sorting and filters, as the server knows it. */
  id: string;
  /** Ids it had before, so views and settings from then still fit. */
  formerIds?: readonly string[];
  /** Also names the column in menus, on cards, and in files. */
  header: string;
  /** Shown in the header instead of its name. */
  headerContent?: Content;
  /** Text, or a composable for richer content. Shows `value` by default. */
  cell?: (row: T) => string | number | void;
  /** Without it, the column cannot be sorted, searched, or exported. */
  value?: (row: T) => CellValue;
  /** px. Columns without a width share what is left. */
  width?: number;
  /** px. Defaults to 120. */
  minWidth?: number;
  align?: "start" | "center" | "end";
  /** Keeps the column in view while the others scroll sideways. */
  pin?: "start" | "end";
  /** Columns with a `value` can be sorted unless this is false. */
  sortable?: boolean;
  /** The first press sorts from high to low, as people expect of dates and amounts. */
  descendingFirst?: boolean;
  /** Your own order, from low to high. */
  compare?: (a: T, b: T) => number;
  filter?: ColumnFilter<T>;
  /** false leaves this column out of the global search. */
  searchable?: boolean;
  /** false keeps it out of the list of columns to hide. */
  hideable?: boolean;
  initiallyHidden?: boolean;
  /** false takes away the handle for changing its width. There is none without the label `resize` either. */
  resizable?: boolean;
  /** false keeps it in its place. It only matters with `hasColumnMenu`, as the next two. */
  movable?: boolean;
  /** false takes away the choices for keeping it in view. */
  pinnable?: boolean;
  /** People can put rows with the same value together, e.g. by status. Only for rows that are all here, not for those of a server. */
  groupable?: boolean;
  /** Below the column, over all rows that match, e.g. a total. In the head of a group it is over the rows of that group. */
  footer?: (rows: readonly T[]) => string | number | void;
  headerModifier?: ModifierChain;
  /** For the cells of this column. A function gets the row, e.g. to mark a value that is too high. */
  cellModifier?: ModifierChain | ((row: T) => ModifierChain | undefined);
  footerModifier?: ModifierChain;
  /** Cells hold buttons or fields. The table then works like a spreadsheet: one Tab stop, and arrow keys between cells. */
  interactive?: boolean;
}

/** What a server needs to know to find the rows. */
export interface DataTableQuery {
  search: string;
  /** By column id. Text, string[] for choices, NumberRange, or boolean. */
  filters: Record<string, unknown>;
  sort: readonly SortOrder[];
}
export interface DataTableSelection<T> {
  keys: readonly LazyItemKey[];
  /** The selected rows that are known here. On a server there can be more. */
  rows: readonly T[];
  /** Everything that matches the search and filters, also on pages that are not loaded. */
  isAll: boolean;
  clear: () => void;
}

/** Pages made here, from rows that are all known. */
export interface LocalPaging {
  labels: PaginationLabels;
  pageSizes?: readonly number[];
}
/** Pages from a server. `rows` is then one page: { ...rememberPagination(), totalItems, labels }. */
export interface ServerPaging extends Omit<PaginationProps, "modifier"> {
  sort?: SortOrder | null;
  onSortChange?: (sort: SortOrder | null) => void;
}

/** `animationSpec` is for what opens and closes: groups, details of a row, the filters, and the bar for selected rows. */
export interface DataTableProps<T> extends WithModifier, DataTableLook, Animated {
  /** Name of the table. */
  caption: string;
  hideCaption?: boolean;
  columns: readonly DataColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => LazyItemKey;
  /** Words for the parts that are used; others can come from LocalDataTableLabels. */
  labels?: Partial<DataTableLabels>;
  /** rememberDataTableState(), to read or change sorting, filters, and the selection from outside. */
  state?: DataTableState;
  /**
   * Local paging, or that of a server. With a server, sorting, searching, and filtering are up to it as well: rows are
   * shown as they come, and `onQueryChange` says what is wanted.
   */
  pagination?: LocalPaging | ServerPaging;
  onQueryChange?: (query: DataTableQuery) => void;
  searchable?: boolean;
  selectable?: boolean;
  /** Buttons for the selected rows, in the bar that appears with the first one. */
  selectionActions?: (selection: DataTableSelection<T>) => void;
  /** More about one row, below it. Adds a button that opens and closes it. */
  rowDetails?: (row: T) => void;
  /** What a row is called in "Select ...", "Details of ...". The text of the first column by default. */
  rowLabel?: (row: T) => string;
  /** Name of the CSV file, without ".csv". Adds a button for it. */
  exportFileName?: string;
  /** Instead of the file made from the rows here, e.g. when most of them are on a server. */
  onExport?: (query: DataTableQuery) => void;
  /** A menu for hiding columns and for the density. */
  hasViewMenu?: boolean;
  /**
   * A menu in the head of every column, to move it, keep it in view, hide it, and group by it. Heads can then be dragged to
   * another place too. It needs the labels for that, from `columnMenu` on.
   */
  hasColumnMenu?: boolean;
  /** Something of your own next to the search field. */
  toolbar?: Content;
  loading?: boolean;
  /** How many placeholder rows. Defaults to the page size, up to 10. */
  loadingRows?: number;
  /** Instead of the rows when there are none at all. */
  empty?: string | Content;
  /** Instead of the rows, after loading them failed. */
  failed?: string | Content | null;
  onRetry?: () => void;
  verticalAlign?: "top" | "middle";
  /** For one row. To change all of them, use `parts`. */
  rowModifier?: (row: T, state: { isSelected: boolean }) => ModifierChain | undefined;
  /** Scrolls in a box of its own, with the header always in view. Otherwise the header stays in view while all columns fit. */
  maxHeight?: Size;
  /** Rows become cards when the table itself is narrower than this, in px. Defaults to 600; false never does that. */
  cardsBelow?: number | false;
  /** "grid" is for cells with controls, see DataColumn.interactive. */
  navigation?: "table" | "grid";
  /** From this many rows on, only those near the screen are on the page. Defaults to 100. */
  lazyFrom?: number;
}
