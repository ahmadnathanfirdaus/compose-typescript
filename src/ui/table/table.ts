import {
  BasicTable, Arrangement, Modifier, Element, Column, Announcement, rememberDelayedVisible, type Content, type ModifierChain, type WithModifier,
} from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Pagination, type PaginationProps } from "../paging/pagination.ts";
import { rememberLabels, type LoadingLabels } from "../loading/loading-labels.ts";
import { Text } from "../text/text.ts";
import { fittingColors } from "./fitting-colors.ts";
import { tableColors, usePlateCss } from "./table-css.ts";
import { alignment, EmptyRow, PlaceholderRows, PlateRefreshLine, type CellAlign, type CellVerticalAlign } from "./table-parts.ts";

/** `label` is the text of the head, and `border` the lines between rows. */
export type TableColors = "container" | "content" | "label" | "headerContainer" | "border";
/** `frame` is the plate that scrolls sideways, and `head` the row with the names of the columns. */
export type TableParts = "frame" | "caption" | "head" | "headCell" | "row" | "cell";
/** `contentPadding` is that of every cell. */
export interface TableLook extends Look<TableColors, TableParts> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { table: TableLook }
}

export interface TableColumn<T> {
  /** Name of the column. */
  header: string;
  /** Shown in the header instead of its name, e.g. the name with a button for help. */
  headerContent?: Content;
  /** Cell text, or a composable for richer content. */
  cell: (row: T) => string | number | void;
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
  /** Page numbers below the table. `rows` is then one page: Table({ ..., pagination: { ...rememberPagination(), totalItems, labels } }). */
  pagination?: Omit<PaginationProps, "modifier">;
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

/** A plain table; for sorting, filters, and selecting rows there is DataTable. The first column becomes row headers; scrolls sideways on narrow screens. */
export const Table = <T>(props: TableProps<T>): void => {
  usePlateCss();
  const p: TableProps<T> = { ...props, ...lookFor("table", props) };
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
  const { parts = {}, contentPadding, rowModifier } = p;
  const padding = lookModifier({ contentPadding });
  const own = Modifier.fillMaxWidth().css(tableColors(fittingColors(p.colors))).overrideWith(lookModifier({ shape: p.shape, textStyle: p.textStyle }));
  Element("div", {
    modifier: own.overrideWith(parts.frame).overrideWith(modifier),
    attrs: { role: "region", "aria-label": p.caption, tabindex: 0, "data-k-table": "", "data-k-valign": p.verticalAlign ?? null },
  }, () => {
    BasicTable({
      caption: p.caption, rows: showsPlaceholders ? [] : p.rows, rowKey: p.rowKey, captionModifier: parts.caption, headerModifier: parts.head,
      rowModifier: rowModifier ? (row) => (parts.row ?? Modifier).overrideWith(rowModifier(row)) : parts.row,
      columns: p.columns.map((c) => {
        const { cellModifier } = c;
        const cell = alignment(c.align).then(padding).overrideWith(parts.cell);
        return {
          header: c.header, headerContent: c.headerContent,
          cell: (row: T) => {
            const text = c.cell(row);
            if (text !== undefined) Text(text, { modifier: wholeWords });
          },
          headerModifier: alignment(c.align).then(oneLine).then(padding).overrideWith(parts.headCell).overrideWith(c.headerModifier),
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
