import type { Content, DataTableBehavior, DataTableSelection, LocalPaging, ModifierChain, ServerPaging, WithModifier } from "../../framework.ts";
import type { Animated } from "../overlay/theme-speed.ts";
import type { Look } from "../look/customize.ts";
import type { TableColors, TableParts } from "../table/table.ts";
import type { PaginationLook } from "../paging/pagination.ts";

/** `selected` is the color of chosen rows, and `indicator` their mark and that of a width that is being changed. */
export type DataTableColors = TableColors | "selected" | "indicator";
/** `frame` is the plate that scrolls, `head` the row with the names of the columns, `group` the row above rows that belong together, and `filters` the panel with the fields. */
export type DataTableParts = TableParts | "sortButton" | "footer" | "toolbar" | "group" | "filters" | "selectionBar" | "pagination";
/** `shape`, `textStyle`, and `colors` are for the frame, and `contentPadding` for every cell. */
export interface DataTableLook extends Look<DataTableColors, DataTableParts> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { dataTable: DataTableLook }
}

/** `animationSpec` is for what opens and closes: groups, details of a row, the filters, and the bar for selected rows. */
export interface DataTableProps<T> extends Omit<DataTableBehavior<T>, "pagination">, WithModifier, DataTableLook, Animated {
  hideCaption?: boolean;
  /**
   * Local paging, or that of a server. With a server, sorting, searching, and filtering are up to it as well: rows are
   * shown as they come, and `onQueryChange` says what is wanted.
   */
  pagination?: LocalPaging | (ServerPaging & PaginationLook);
  searchable?: boolean;
  /** Buttons for the selected rows, in the bar that appears with the first one. */
  selectionActions?: (selection: DataTableSelection<T>) => void;
  /** Name of the CSV file, without ".csv". Adds a button for it. */
  exportFileName?: string;
  /** A menu for hiding columns and for the density. */
  hasViewMenu?: boolean;
  /**
   * A menu in the head of every column, to move it, keep it in view, hide it, and group by it. Heads can then be dragged to
   * another place too. It needs the labels for that, from `columnMenu` on.
   */
  hasColumnMenu?: boolean;
  /** Something of your own next to the search field. */
  toolbar?: Content;
  onRetry?: () => void;
  verticalAlign?: "top" | "middle";
  /** For one row. To change all of them, use `parts`. */
  rowModifier?: (row: T, state: { isSelected: boolean }) => ModifierChain | undefined;
}
