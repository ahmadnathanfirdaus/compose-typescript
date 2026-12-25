import { Pagination, type PaginationProps } from "../../paging/pagination.ts";
import { key, type Content } from "../../runtime/composer.ts";
import { Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Typography } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { Column } from "../layout/flex.ts";
import { Announcement } from "../loading/announcement.ts";
import { rememberDelayedVisible } from "../loading/delayed-visible.ts";
import { rememberLabels, type LoadingLabels } from "../loading/loading-labels.ts";
import { RefreshLine } from "../loading/refresh-line.ts";
import { Text } from "../text/text.ts";
import { cellModifier, EmptyRow, PlaceholderRows, type CellAlign, type CellVerticalAlign } from "./table-parts.ts";

export interface TableColumn<T> {
  /** Name of the column. */
  header: string;
  /** Shown in the header instead of its name, e.g. the name with a button for help. */
  headerContent?: Content;
  /** Cell text, or a composable for richer content. */
  cell: (row: T) => string | number | void;
  align?: CellAlign;
}
export interface TableProps<T> extends WithModifier {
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
  /** Only needed when LocalLoadingLabels has none. */
  labels?: Pick<LoadingLabels, "loading">;
}

/** A plain table; for sorting, filters, and selecting rows there is DataTable. The first column becomes row headers; scrolls sideways on narrow screens. */
export const Table = <T>(p: TableProps<T>): void => {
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
        RefreshLine(loading && p.rows.length > 0, labels.loading);
        TableRegion(p, showsPlaceholders);
      });
    } else {
      TableRegion(p, false);
    }
    if (p.pagination) Pagination(p.pagination);
  });
};

const TableRegion = <T>(p: TableProps<T>, showsPlaceholders: boolean, modifier?: WithModifier["modifier"]): void => {
  Element("div", {
    modifier: Modifier.fillMaxWidth().horizontalScroll().then(modifier),
    attrs: { role: "region", "aria-label": p.caption, tabindex: 0 },
  }, () => {
    Element("table", {}, () => {
      Text(p.caption, { as: "caption", style: Typography.label, color: Colors.muted, textAlign: "start", modifier: Modifier.padding({ bottom: 8 }) });
      Element("thead", {}, () => Element("tr", {}, () => {
        for (const c of p.columns) {
          key(c.header, () => Element("th", {
            modifier: cellModifier(c.align, p.verticalAlign).css({ "font-weight": "600", "white-space": "nowrap" }), attrs: { scope: "col" },
            ...(!c.headerContent && { text: c.header }),
          }, c.headerContent));
        }
      }));
      Element("tbody", {}, () => {
        if (showsPlaceholders) return PlaceholderRows(p.loadingRows ?? Math.min(10, p.pagination?.pageSize ?? 5), p.columns.length);
        for (const row of p.rows) {
          key(p.rowKey(row), () => Element("tr", {}, () => {
            p.columns.forEach((c, i) => key(c.header, () => {
              const cell = cellModifier(c.align, p.verticalAlign).css({ "font-weight": i === 0 ? "600" : "400" });
              const render = () => {
                const text = c.cell(row);
                if (text !== undefined) Text(text);
              };
              if (i === 0) Element("th", { modifier: cell, attrs: { scope: "row" } }, render);
              else Element("td", { modifier: cell }, render);
            }));
          }));
        }
        if (!p.rows.length && !p.loading && p.empty !== undefined) EmptyRow(p.empty, p.columns.length);
      });
    });
  });
};
