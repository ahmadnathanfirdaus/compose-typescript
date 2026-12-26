import type { DataTableLabels } from "../../framework.ts";

/** Words of a DataGrid. Those that nobody gives, here or for the whole app through LocalDataTableLabels, are in English. */
export interface DataGridLabels extends DataTableLabels {
  /** The first entries in the menu of a column. */
  sortAscending: string;
  sortDescending: string;
  unsort: string;
  /** Opens the filters from there. */
  filterColumn: string;
  /** Opens the list of columns from there. */
  manageColumns: string;
  /** In the list of columns: back to how they were at first. */
  resetColumns: string;
  /** Instead of the rows, while there are none. */
  noRows: string;
}
const plural = (count: number, one: string): string => `${String(count).replace(/\B(?=(\d{3})+$)/g, ",")} ${one}${count === 1 ? "" : "s"}`;

/** Internal. */
export const ENGLISH: DataGridLabels = {
  loading: "Loading\u2026", retry: "Try again", search: "Search\u2026", results: (count) => plural(count, "row"), noMatches: "No results found.", filters: "Filters", clearFilters: "Remove all",
  minimum: "Minimum", maximum: "Maximum", any: "Any", yes: "Yes", no: "No", view: "Columns", columns: "Columns", density: "Density", comfortable: "Standard", compact: "Compact", export: "Download as CSV",
  sortBy: "Sort by", ascending: (column) => `${column}, ascending`, descending: (column) => `${column}, descending`, selectRow: (row) => `Select row ${row}`, selectPage: "Select all rows",
  selectAll: (count) => `Select all ${plural(count, "row")}`, selected: (count) => `${plural(count, "row")} selected`, clearSelection: "Clear", copy: "Copy", copied: "Copied", details: (row) => `Details of ${row}`,
  resize: (column) => `Width of ${column}`, columnMenu: (column) => `${column} column menu`, moveToStart: "Move left", moveToEnd: "Move right", columnMoved: (column, position, count) => `${column} is now column ${position} of ${count}`,
  pinToStart: "Pin to left", pinToEnd: "Pin to right", unpin: "Unpin", hideColumn: "Hide column", groupBy: "Group", ungroup: "Stop grouping", groupCount: (count) => `(${count})`,
  sortAscending: "Sort by ASC", sortDescending: "Sort by DESC", unsort: "Unsort", filterColumn: "Filter", manageColumns: "Manage columns", resetColumns: "Reset", noRows: "No rows",
};
