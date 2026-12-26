import type { Content } from "../../runtime/composer.ts";
import type { LazyItemKey } from "../../lazy/types.ts";
import type { PaginationLabels } from "../../paging/pagination-labels.ts";
import type { SortOrder } from "../../paging/remember-pagination.ts";
import type { ModifierChain, Size } from "../../style/modifier.ts";
import type { DataTableLabels } from "./data-table-labels.ts";
import type { DataTableState } from "./data-table-state.ts";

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
  | { type: "choice"; options: readonly { value: string; label: string }[] }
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
  /** false keeps it in its place. It only matters where columns have a menu, as the next two. */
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
export interface ServerPaging {
  /** Starts at 1. */
  page: number;
  pageSize: number;
  totalItems: number;
  labels: PaginationLabels;
  /** Address per page. Makes every number a real link, which also works in a new tab and before the script has loaded. */
  hrefFor?: (page: number) => string;
  /** For pages that are not in the address. Not called when there are links. */
  onPageChange?: (page: number) => void;
  /** Sizes to choose from. No choice without them. */
  pageSizes?: readonly number[];
  onPageSizeChange?: (pageSize: number) => void;
  /** How many numbers to show on both sides of the current one. Defaults to 1. */
  siblings?: number;
  sort?: SortOrder | null;
  onSortChange?: (sort: SortOrder | null) => void;
}
type WithoutWords<P extends { labels: PaginationLabels }> = Omit<P, "labels"> & Partial<Pick<P, "labels">>;

/** What a table for data does, whatever it looks like. */
export interface DataTableBehavior<T> {
  /** Name of the table. */
  caption: string;
  /** What is shown of every row. See `DataColumn` for all that a column can do. */
  columns: readonly DataColumn<T>[];
  /** The data. With pages from a server, the rows of the open page. */
  rows: readonly T[];
  /** What a row is known by, such as its id. It keeps the choice of a row when the order changes. */
  rowKey: (row: T) => LazyItemKey;
  /** Words for the parts that are used; others can come from LocalDataTableLabels. */
  labels?: Partial<DataTableLabels>;
  /** rememberDataTableState(), to read or change sorting, filters, and the selection from outside. */
  state?: DataTableState;
  /**
   * Local paging, or that of a server. With a server, sorting, searching, and filtering are up to it as well: rows are
   * shown as they come, and `onQueryChange` says what is wanted.
   */
  pagination?: WithoutWords<LocalPaging> | WithoutWords<ServerPaging>;
  /** Runs when people sort, search, or filter, with all that they ask for. */
  onQueryChange?: (query: DataTableQuery) => void;
  /** Puts a checkbox before every row. */
  selectable?: boolean;
  /** More about one row, below it. Adds a button that opens and closes it. */
  rowDetails?: (row: T) => void;
  /** What a row is called in "Select ...", "Details of ...". The text of the first column by default. */
  rowLabel?: (row: T) => string;
  /** Name of the CSV file, without ".csv". There is one with this or with `onExport`. */
  exportFileName?: string;
  /** Instead of the file made from the rows here, e.g. when most of them are on a server. */
  onExport?: (query: DataTableQuery) => void;
  /** Shows placeholders until there are rows. Rows that are there already stay. */
  loading?: boolean;
  /** How many placeholder rows. Defaults to the page size, up to 10. */
  loadingRows?: number;
  /** Instead of the rows when there are none at all. */
  empty?: string | Content;
  /** Instead of the rows, after loading them failed. */
  failed?: string | Content | null;
  /** Scrolls in a box of its own, with the header always in view. Otherwise the header stays in view while all columns fit. */
  maxHeight?: Size;
  /** Rows become cards when the table itself is narrower than this, in px. Defaults to 600; false never does that. */
  cardsBelow?: number | false;
  /** "grid" is for cells with controls, see DataColumn.interactive. */
  navigation?: "table" | "grid";
  /** From this many rows on, only those near the screen are on the page. Defaults to 100. */
  lazyFrom?: number;
}
