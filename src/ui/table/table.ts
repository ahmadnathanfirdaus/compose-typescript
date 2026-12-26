import {
  BasicTable, Arrangement, Modifier, Element, Column, Announcement, rememberDelayedVisible, type Content, type ModifierChain, type HeaderState, type SortOrder, type SortValue, type WithModifier,
} from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Pagination, type PaginationProps } from "../paging/pagination.ts";
import { rememberLabels, type LoadingLabels } from "../loading/loading-labels.ts";
import { Text } from "../text/text.ts";
import { fittingColors } from "./fitting-colors.ts";
import { SortArrow, useSortCss } from "./sort-head.ts";
import { tableColors, usePlateCss } from "./table-css.ts";
import { alignment, EmptyRow, PlaceholderRows, PlateRefreshLine, type CellAlign, type CellVerticalAlign } from "./table-parts.ts";

/** `label` is the text of the head, and `border` the lines between rows. */
export type TableColors = "container" | "content" | "label" | "headerContainer" | "border";
/** `frame` is the plate that scrolls sideways, and `head` the row with the names of the columns. */
export type TableParts = "frame" | "caption" | "head" | "headCell" | "sortButton" | "row" | "cell";
/** `contentPadding` is that of every cell. */
export interface TableLook extends Look<TableColors, TableParts> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { table: TableLook }
}

export interface TableColumn<T> {
  /** Name of the column. It is also what `sort` calls it, unless there is an `id`. */
  header: string;
  id?: string;
  /** Shown in the header instead of its name, e.g. the name with a button for help. */
  headerContent?: Content;
  /** Cell text, or a composable for richer content. */
  cell: (row: T) => string | number | void;
  /** What the rows are sorted by, e.g. (order) => order.total. People can then sort by pressing the head, and the table does the rest. */
  sortBy?: (row: T) => SortValue;
  /** People can press the head, and onSortChange says what they want. For rows that a server sorts. */
  sortable?: boolean;
  /** The first press sorts from high to low, as people expect of dates and amounts. */
  descendingFirst?: boolean;
  align?: CellAlign;
  headerModifier?: ModifierChain;
  /** For the cells of this column. A function gets the row, e.g. to mark a value that is too high. */
  cellModifier?: ModifierChain | ((row: T) => ModifierChain | undefined);
}
export interface TableProps<T> extends WithModifier, TableLook {
  caption: string;
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  /** What the rows are sorted by. Without it the table keeps that itself, beginning with `initialSort`. */
  sort?: SortOrder | null;
  initialSort?: SortOrder | null;
  onSortChange?: (sort: SortOrder) => void;
  /**
   * Page numbers below the table. `rows` is then one page: Table({ ..., pagination: { ...rememberPagination(), totalItems, labels } }).
   * The `sort` in it is used too, for columns that are `sortable`.
   */
  pagination?: Omit<PaginationProps, "modifier"> & { sort?: SortOrder | null; onSortChange?: (sort: SortOrder | null) => void };
  /** Old rows stay while new ones load; without rows there are placeholders. Needs the word `loading`. */
  loading?: boolean;
  /** How many placeholder rows. Defaults to the page size, up to 10. */
  loadingRows?: number;
  /** Instead of the rows when there are none: a text, or a composable. */
  empty?: string | Content;
  /** Where cells sit in a row that is higher than they are. Defaults to "top". */
  verticalAlign?: CellVerticalAlign;
  /** For one row. To change all of them, use `parts`. */
  rowModifier?: (row: T) => ModifierChain | undefined;
  /** Only needed when LocalLoadingLabels has none. */
  labels?: Pick<LoadingLabels, "loading">;
}

/**
 * For reading: rows as they are, which people can also sort by a column that has `sortBy`. The first column names the rows for
 * screen readers, and on narrow screens the table scrolls sideways.
 *
 *   Table({
 *     caption: "Orders", rows: orders, rowKey: (o) => o.id,
 *     columns: [
 *       { header: "Customer", sortBy: (o) => o.customer, cell: (o) => o.customer },
 *       { header: "Total", align: "end", descendingFirst: true, sortBy: (o) => o.total, cell: (o) => money(o.total) },
 *     ],
 *   });
 *
 * To search, filter, select rows, arrange columns, or show thousands of rows, use DataTable.
 */
export const Table = <T>(props: TableProps<T>): void => {
  usePlateCss();
  const p: TableProps<T> = { ...props, ...lookFor("table", props) };
  if (p.columns.some((c) => c.sortable || c.sortBy)) useSortCss();
  if (import.meta.env.DEV && p.pagination && p.columns.some((c) => c.sortBy)) {
    throw new Error("Table: `rows` is only one page here, so sorting it with `sortBy` would leave out the other pages. Use `sortable: true` and sort in onSortChange, or a DataTable, which has all rows.");
  }
  // Tables without the newer options keep their single element.
  if (!p.pagination && p.loading === undefined) return TableRegion(p, false, p.modifier);
  Column({ modifier: Modifier.fillMaxWidth().then(p.modifier), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    const loading = p.loading ?? false;
    const showsPlaceholders = rememberDelayedVisible(loading && !p.rows.length).value;
    if (p.loading !== undefined) {
      const labels = rememberLabels<Pick<LoadingLabels, "loading">>("Table", p.labels, ["loading"]);
      const isEmpty = !loading && !showsPlaceholders && !p.rows.length;
      Announcement(showsPlaceholders ? labels.loading : isEmpty && typeof p.empty === "string" ? p.empty : "");
      Element("div", { modifier: Modifier.fillMaxWidth().position("relative"), attrs: { "aria-busy": loading ? "true" : null } }, () => {
        PlateRefreshLine(loading && p.rows.length > 0, labels.loading);
        TableRegion(p, showsPlaceholders);
      });
    } else {
      TableRegion(p, false);
    }
    if (p.pagination) Pagination(p.pagination);
  });
};

/** A narrow table scrolls instead of breaking its words and numbers. */
const wholeWords = Modifier.css({ "overflow-wrap": "inherit" });
/** The names of columns stay on one line, because the table can scroll. */
const oneLine = Modifier.css({ "white-space": "nowrap" });

const TableRegion = <T>(p: TableProps<T>, showsPlaceholders: boolean, modifier?: WithModifier["modifier"]): void => {
  const { parts = {}, contentPadding, rowModifier, pagination } = p;
  const onSortChange = p.onSortChange ?? pagination?.onSortChange;
  const padding = lookModifier({ contentPadding });
  const own = Modifier.fillMaxWidth().css(tableColors(fittingColors(p.colors))).overrideWith(lookModifier({ shape: p.shape, textStyle: p.textStyle }));
  Element("div", {
    modifier: own.overrideWith(parts.frame).overrideWith(modifier),
    attrs: { role: "region", "aria-label": p.caption, tabindex: 0, "data-k-table": "", "data-k-valign": p.verticalAlign ?? null },
  }, () => {
    BasicTable({
      sort: p.sort === undefined ? pagination?.sort : p.sort, initialSort: p.initialSort, onSortChange, sortButtonModifier: padding.overrideWith(parts.sortButton),
      caption: p.caption, rows: showsPlaceholders ? [] : p.rows, rowKey: p.rowKey, captionModifier: parts.caption, headerModifier: parts.head,
      rowModifier: rowModifier ? (row) => (parts.row ?? Modifier).overrideWith(rowModifier(row)) : parts.row,
      columns: p.columns.map((c) => {
        const { cellModifier } = c;
        const cell = alignment(c.align).then(padding).overrideWith(parts.cell);
        const isSortable = Boolean(c.sortBy || (c.sortable && onSortChange));
        return {
          header: c.header, id: c.id, sortBy: c.sortBy, sortable: c.sortable, descendingFirst: c.descendingFirst,
          headerContent: isSortable ? ({ sorted }: HeaderState) => {
            c.headerContent ? c.headerContent() : Text(c.header, { modifier: wholeWords });
            SortArrow(sorted !== null);
          } : c.headerContent,
          cell: (row: T) => {
            const text = c.cell(row);
            if (text !== undefined) Text(text, { modifier: wholeWords });
          },
          // A button in it fills the cell, and has the distances itself.
          headerModifier: alignment(c.align).then(oneLine).then(isSortable ? undefined : padding).overrideWith(parts.headCell).overrideWith(c.headerModifier),
          cellModifier: typeof cellModifier === "function" ? (row: T) => cell.overrideWith(cellModifier(row)) : cell.overrideWith(cellModifier),
        };
      }),
      moreRows: () => {
        if (showsPlaceholders) PlaceholderRows(p.loadingRows ?? Math.min(10, p.pagination?.pageSize ?? 5), p.columns.length, padding);
        else if (!p.rows.length && !p.loading && p.empty !== undefined) EmptyRow(p.empty, p.columns.length);
      },
    });
  });
};
