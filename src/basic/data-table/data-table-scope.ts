import type { SortOrder } from "../../paging/remember-pagination.ts";
import type { ToggleableState } from "../../style/modifier/selection.ts";
import type { ModifierChain } from "../../style/modifier.ts";
import type { DataTableLabels } from "./data-table-labels.ts";
import type { DataTableState } from "./data-table-state.ts";
import type { DataColumn, DataTableSelection, ServerPaging } from "./types.ts";

/** A checkbox to draw: that of a row, or the one for every row on this page. */
export interface DataTableCheckbox {
  /** "indeterminate" when only some of the rows on the page are chosen. */
  state: ToggleableState;
  /** Its name for screen readers. There is no room for it next to the checkbox, except above cards. */
  label: string;
  enabled: boolean;
  /** false for the one that is for the whole page. */
  isRow: boolean;
  onToggle: () => void;
  /** Belongs on the checkbox: it notices Shift, which chooses everything in between. */
  modifier: ModifierChain;
}

/** One order to choose where there are no heads to press. */
export interface DataTableSortChoice extends SortOrder {
  /** For a <select>, such as "price" and "-price". */
  value: string;
  /** e.g. "Price, high to low". */
  label: string;
}

/** One column in a list of those to show. */
export interface DataTableColumnChoice<T> {
  column: DataColumn<T>;
  isShown: boolean;
  /** false for the last one that is shown. */
  enabled: boolean;
  onShownChange: (isShown: boolean) => void;
}

/** What page numbers need, whether the pages are made here or by a server. */
export interface DataTablePaging extends Omit<ServerPaging, "labels" | "sort" | "onSortChange"> {
  labels?: ServerPaging["labels"];
}

/** For the bar about the chosen rows. It stays as it was while the bar slides away. */
export interface DataTableSelectionTools<T> extends DataTableSelection<T> {
  /** How many rows are chosen, also those that only the server knows. */
  count: number;
  /** Chooses everything that matches, `totalItems` rows. null when that is so already. */
  selectAll: (() => void) | null;
  totalItems: number;
  /** Copies the chosen rows as cells for a spreadsheet, and says so. null when some of them are only on the server. */
  copy: (() => Promise<void>) | null;
}

/** Everything that the tools around a table need: search fields, menus, page numbers. All of it follows the table. */
export interface DataTableScope<T> {
  /** Search, filters, the density, and so on, to read and to change. */
  readonly state: DataTableState;
  readonly labels: DataTableLabels;
  readonly locale: string;
  /** All columns, in the order that people gave them. */
  readonly columns: readonly DataColumn<T>[];
  /** Those that are shown. */
  readonly visibleColumns: readonly DataColumn<T>[];
  /** For a menu to hide columns. Without those that are not `hideable`. */
  readonly columnChoices: readonly DataTableColumnChoice<T>[];
  /** Everything that matches the search and the filters, on all pages. Only this page when a server does the paging. */
  readonly matching: readonly T[];
  /** This page. */
  readonly rows: readonly T[];
  /** How many rows match, also those that only the server knows. */
  readonly totalItems: number;
  /** Rows come from a server, one page at a time. */
  readonly isServer: boolean;
  /** The order as it is, whoever keeps it. The first one counts most. */
  readonly sort: readonly SortOrder[];
  readonly setSort: (sort: readonly SortOrder[]) => void;
  /** For a <select> above cards. Two for every column that can be sorted. */
  readonly sortChoices: readonly DataTableSortChoice[];
  /** null without `pagination`. */
  readonly paging: DataTablePaging | null;
  /** Chooses the rows of this page. The table has it in its head, and cards need it above them. */
  readonly pageCheckbox: DataTableCheckbox;
  readonly selection: DataTableSelection<T>;
  /** How many rows are chosen, also those that only the server knows. */
  readonly selectedCount: number;
  /** Saves the CSV file, or calls `onExport`. null without `exportFileName` and `onExport`. */
  readonly exportRows: (() => void) | null;
}

/** The head of one column. */
export interface DataTableHeader<T> {
  column: DataColumn<T>;
  /** What is drawn is inside of a button then. */
  canSort: boolean;
  /** null while the rows are sorted by other columns. */
  sorted: "ascending" | "descending" | null;
  /** Its place among several columns that the rows are sorted by, from 1. null when there is only one. */
  position: number | null;
  /** Draws the name of the column, or its `headerContent`. */
  name: () => void;
}

export interface DataTableColumnAction {
  name: "moveToStart" | "moveToEnd" | "pinToStart" | "pinToEnd" | "unpin" | "groupBy" | "ungroup" | "hide";
  /** From the labels. */
  label: string;
  enabled: boolean;
  /** Close the menu first. The focus comes back to its button, wherever that is now. */
  run: () => void;
}
/** A menu to draw in the head of a column. */
export interface DataTableColumnMenu<T> {
  column: DataColumn<T>;
  /** For entries of your own, such as for the order: `table.setSort([{ column: column.id, descending: true }])`. */
  table: DataTableScope<T>;
  /** Name of the button and of the menu. */
  label: string;
  actions: readonly DataTableColumnAction[];
  /** Belongs on the button that opens the menu, together with `aria-haspopup="menu"`. */
  buttonModifier: ModifierChain;
}

/** The button that opens the details of a row. */
export interface DataTableDetailsButton {
  label: string;
  isOpen: boolean;
  onClick: () => void;
  /** Belongs on the button: says that it opens something, and what. */
  modifier: ModifierChain;
}

/** The head of rows with the same value. */
export interface DataTableGroup<T> {
  /** The value that its rows have in common. */
  text: string;
  /** On all pages. */
  rows: readonly T[];
  isClosed: boolean;
}
