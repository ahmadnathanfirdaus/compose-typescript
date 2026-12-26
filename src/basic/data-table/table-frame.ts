import { Element } from "../../foundation/element.ts";
import type { Attachment } from "../../host/types.ts";
import { key, type Content } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import { Modifier, px } from "../../style/modifier.ts";
import { layOutColumns, type PlacedColumn } from "./column-layout.ts";
import { gridKeys } from "./grid-keys.ts";
import { TableBody } from "./table-body.ts";
import { isHidden, type TableContext } from "./table-context.ts";
import { cellBase, drawText, TableHead } from "./table-head.ts";

/** Lets the header stick to the screen while nothing has to scroll sideways. */
const fitWatcher: Attachment = {
  name: "tableFit", value: null,
  setup: (box) => {
    if (typeof ResizeObserver === "undefined") return;
    const table = box.firstElementChild!;
    const observer = new ResizeObserver(() => box.toggleAttribute("data-k-fits", (table as HTMLElement).offsetWidth <= box.clientWidth + 1));
    observer.observe(box);
    observer.observe(table);
    return () => observer.disconnect();
  },
};

export interface RowsState {
  showsPlaceholders: boolean;
  /** There is a search or a filter. */
  isNarrowed: boolean;
}

/** The table in the box that scrolls. */
export const TableFrame = <T>(c: TableContext<T>, rowsState: RowsState): void => {
  const { p, state, tools, rows, isGrid } = c;
  const hidden = p.columns.filter((column) => isHidden(state, column)).map((column) => column.id).join("\n");
  const layOut = (widths: Readonly<Record<string, number>>) => layOutColumns(p.columns, { hidden: (column) => isHidden(state, column), widths, tools, hasMenu: p.columnMenu !== undefined });
  // Without the widths, so dragging one does not run every row again.
  const { columns } = remember(p.columns, hidden, tools.join(), () => layOut({}));
  const { columns: placed, minWidth, isFixed } = layOut(state.widths);
  const insets = Object.fromEntries(placed.flatMap((column, i) => (column.pin ? [[`--k-dt-inset-${i}`, `${column.inset}px`]] : [])));
  const hasFooter = rows.length > 0 && columns.some((x) => x.column?.footer);

  let box = Modifier.attrs({ "data-k-dt-box": p.maxHeight === undefined ? "wide" : "tall" }).attach(fitWatcher);
  if (p.maxHeight !== undefined) box = box.css({ "max-height": px(p.maxHeight) });
  let table = Modifier.style({ width: isFixed ? `${minWidth}px` : "100%", "min-width": `${minWidth}px`, ...insets });
  if (isGrid) table = table.attach(gridKeys({ layout: c.layout, rows: c.entries?.length ?? rows.length, columns: columns.length }));

  Element("div", { modifier: box.overrideWith(p.frameModifier), attrs: { role: "region", "aria-label": p.caption, tabindex: isGrid ? -1 : 0 } }, () => {
    Element("table", {
      modifier: table,
      attrs: {
        role: isGrid ? "grid" : "table", "aria-rowcount": c.entries ? -1 : c.totalItems + 1, "aria-multiselectable": isGrid && p.selectable ? "true" : null, tabindex: isGrid ? 0 : null,
      },
    }, () => {
      Element("caption", { modifier: p.captionModifier, text: p.caption });
      Element("colgroup", {}, () => {
        for (const { id, width } of placed) key(id, () => Element("col", { modifier: width === null ? undefined : Modifier.style({ width: `${width}px` }) }));
      });
      TableHead(c, columns);
      const isEmpty = !rows.length || Boolean(p.failed);
      // While rows are loading there are none, or some that only stand for others and are hidden from screen readers.
      if (isEmpty) Element("tbody", { attrs: { role: p.loading ? null : "rowgroup" } }, () => InsteadOfRows(c, columns.length, rowsState));
      else TableBody(c, columns);
      if (hasFooter && !isEmpty) TableFooter(c, columns);
    });
  });
};

const InsteadOfRows = <T>(c: TableContext<T>, columns: number, { showsPlaceholders, isNarrowed }: RowsState): void => {
  const { p, labels } = c;
  if (showsPlaceholders) return PlaceholderRows(c, p.loadingRows ?? Math.min(10, c.paging?.pageSize ?? 5), columns);
  if (p.loading) return;
  const { failed, failure, empty } = p;
  if (failed) return NoticeRow(c, typeof failed === "string" && failure ? () => failure(failed) : failed, columns);
  if (isNarrowed && labels.noMatches !== undefined) NoticeRow(c, labels.noMatches, columns);
  else if (empty !== undefined) NoticeRow(c, empty, columns);
};

const PlaceholderRows = <T>({ p }: TableContext<T>, rows: number, columns: number): void => {
  const { placeholder = () => drawText(p, "\u00a0") } = p;
  for (let i = 0; i < rows; i++) {
    const row = i;
    key(row, () => Element("tr", { attrs: { "aria-hidden": "true" } }, () => {
      for (let j = 0; j < columns; j++) {
        const column = j;
        key(column, () => Element("td", { modifier: p.contentModifier }, () => placeholder(row, column)));
      }
    }));
  }
};

const NoticeRow = <T>({ p, isGrid }: TableContext<T>, notice: string | Content, columns: number): void => {
  Element("tr", { attrs: { role: "row" } }, () => {
    Element("td", { modifier: p.noticeModifier, attrs: { role: isGrid ? "gridcell" : "cell", colspan: columns } }, () => {
      if (typeof notice === "string") drawText(p, notice);
      else notice();
    });
  });
};

const TableFooter = <T>(c: TableContext<T>, columns: readonly PlacedColumn<T>[]): void => {
  const { p } = c;
  Element("tfoot", { attrs: { role: "rowgroup" } }, () => Element("tr", { modifier: p.footerModifier, attrs: { role: "row" } }, () => {
    columns.forEach((placed, i) => key(placed.id, () => {
      const { column } = placed;
      Element("td", {
        modifier: cellBase(placed, i, p.contentModifier).overrideWith(p.cellModifier).overrideWith(column?.footerModifier),
        attrs: { role: c.isGrid ? "gridcell" : "cell", "data-k-tool": column ? null : "", "data-label": column?.footer ? column.header : null },
      }, () => {
        const text = column?.footer?.(c.matching);
        if (text !== undefined) drawText(p, text);
      });
    }));
  }));
};
