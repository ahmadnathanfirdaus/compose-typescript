import {
  rememberLazyListState, pageCountOf, rememberLocale, key, DisposableEffect, remember, rememberUpdatedState, Modifier, px, Element,
  Announcement, visuallyHidden, rememberDelayedVisible, type Attachment, type SortOrder,
} from "../../framework.ts";
import { Pagination } from "../paging/pagination.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import { FailedNotice } from "../loading/notices.ts";
import { fittingColors } from "../table/fitting-colors.ts";
import { useSortCss } from "../table/sort-head.ts";
import { tableColors, usePlateCss } from "../table/table-css.ts";
import { EmptyRow, PlaceholderRows, PlateRefreshLine } from "../table/table-parts.ts";
import { Text } from "../text/text.ts";
import { layOutColumns } from "./column-layout.ts";
import { arrangeColumns } from "./column-order.ts";
import { rememberTableLabels, type DataTableLabels } from "./data-table-labels.ts";
import { rememberDataTableState, type DataTableState } from "./data-table-state.ts";
import { FadingGroups } from "./fading-groups.ts";
import { gridKeys } from "./grid-keys.ts";
import { entriesOf, groupsOf } from "./row-groups.ts";
import { TableBody } from "./table-body.ts";
import { DETAILS, isHidden, queryOf, SELECT, type TableContext } from "./table-context.ts";
import { useCardCss, useTableCss } from "./table-css.ts";
import { cellBase, TableHead } from "./table-head.ts";
import { canSort, filterRows, searchRows, sortRows, textOf } from "./table-query.ts";
import { SelectionBar } from "./selection-bar.ts";
import { TableToolbar } from "./table-toolbar.ts";
import type { DataTableProps, ServerPaging } from "./types.ts";

const DEFAULT_CARDS_BELOW = 600;
/** Typing goes on for a moment; a server does not have to answer every letter. */
const SEARCH_DELAY = 250;

const wordsFor = <T>(p: DataTableProps<T>): (keyof DataTableLabels)[] => {
  const filters = p.columns.flatMap((c) => (c.filter ? [c.filter] : []));
  return [
    "loading",
    ...(p.searchable || filters.length ? ["noMatches", "results"] as const : []),
    ...(p.searchable ? ["search"] as const : []),
    ...(filters.length ? ["filters", "clearFilters"] as const : []),
    ...(filters.some((f) => f.type === "range") ? ["minimum", "maximum"] as const : []),
    ...(filters.some((f) => f.type === "boolean") ? ["any"] as const : []),
    ...(filters.some((f) => f.type === "boolean" && !(f.yes && f.no)) ? ["yes", "no"] as const : []),
    ...(p.hasViewMenu ? ["view", "columns", "density", "comfortable", "compact"] as const : []),
    ...(p.exportFileName !== undefined || p.onExport ? ["export"] as const : []),
    ...(p.cardsBelow !== false && p.columns.some(canSort) ? ["sortBy", "ascending", "descending"] as const : []),
    ...(p.selectable ? ["selectRow", "selectPage", "selectAll", "selected", "clearSelection", "copy", "copied"] as const : []),
    ...(p.rowDetails ? ["details"] as const : []),
    ...(p.hasColumnMenu ? ["columnMenu"] as const : []),
    ...(p.hasColumnMenu && p.columns.some((c) => c.movable !== false) ? ["moveToStart", "moveToEnd", "columnMoved"] as const : []),
    ...(p.hasColumnMenu && p.columns.some((c) => c.pinnable !== false) ? ["pinToStart", "pinToEnd", "unpin"] as const : []),
    ...(p.hasColumnMenu && p.columns.some((c) => c.hideable !== false) ? ["hideColumn"] as const : []),
    ...(p.hasColumnMenu && p.columns.some((c) => c.groupable) ? ["groupBy", "ungroup"] as const : []),
    ...(p.failed !== undefined && p.onRetry ? ["retry"] as const : []),
  ];
};

const isServerPaging = (paging: DataTableProps<never>["pagination"]): paging is ServerPaging => paging !== undefined && "page" in paging;

/** Searches, filters, sorts, and cuts out the page, unless a server does that. */
const rememberContext = <T>(given: DataTableProps<T>, state: DataTableState): TableContext<T> => {
  const { rows, pagination, rowKey } = given;
  const locale = rememberLocale();
  const labels = rememberTableLabels(given.labels, wordsFor(given));
  const { layout } = rememberLazyListState();
  const server = isServerPaging(pagination) ? pagination : null;
  const { onSortChange } = server ?? {};
  state.meet({
    columns: given.columns, sorting: onSortChange ? { sort: server!.sort ? [server!.sort] : [], onSort: (next) => onSortChange(next.at(-1) ?? null) } : null,
  });
  const columns = remember(given.columns, state.order, state.pins, () => arrangeColumns(given.columns, state.order, state.pins));
  const p = columns === given.columns ? given : { ...given, columns };
  const { search, filters, pageSize } = state;
  const sort = onSortChange ? (server!.sort ? [server!.sort] : []) : state.sort;
  const grouped = server ? undefined : columns.find((c) => c.id === state.groupBy && c.value);
  // Groups come in their own order, and the rows in each are sorted by the others.
  const order = grouped ? [sort.find((s) => s.column === grouped.id) ?? { column: grouped.id, descending: false }, ...sort.filter((s) => s.column !== grouped.id)] : sort;

  const found = remember(rows, columns, search, filters, server === null, () => (server ? rows : filterRows(searchRows(rows, columns, search), columns, filters)));
  const matching = remember(found, columns, order.map((s) => `${s.descending}${s.column}`).join(), locale, () => (server ? found : sortRows(found, columns, order, locale)));
  const page = server ? server.page : Math.min(state.page, pageCountOf(matching.length, pageSize));
  const isCut = !server && pagination !== undefined;
  const shown = remember(matching, isCut, page, pageSize, () => (isCut ? matching.slice((page - 1) * pageSize, page * pageSize) : matching));
  const keys = remember(shown, rowKey, () => shown.map(rowKey));
  const groups = remember(matching, grouped, () => grouped && groupsOf(matching, grouped));
  const fading = remember(state, () => new FadingGroups());
  const closed = fading.hidden(state.closedGroups, p);
  const entries = remember(shown, keys, groups, [...closed].join("\n"), () => (groups ? entriesOf(shown, keys, grouped!, groups, closed) : null));

  const title = given.columns.find((c) => !isHidden(state, c)) ?? given.columns[0];
  const tools = [...(p.selectable ? [SELECT] : []), ...(p.rowDetails ? [DETAILS] : [])];
  return {
    p, state, labels, locale, layout, fading, matching, rows: shown, keys, entries, sort, tools,
    titleId: layOutColumns(given.columns, { hidden: (column) => isHidden(state, column), widths: {}, tools: [] }).columns[0]?.id,
    before: server ? (server.page - 1) * server.pageSize : isCut ? (page - 1) * pageSize : 0,
    totalItems: server ? server.totalItems : matching.length, isServer: server !== null,
    isGrid: (p.navigation ?? (columns.some((c) => c.interactive) ? "grid" : "table")) === "grid",
    onSort: (next: readonly SortOrder[]) => (onSortChange ? onSortChange(next.at(-1) ?? null) : state.setSort(next)),
    padding: p.contentPadding === undefined ? undefined : lookModifier({ contentPadding: p.contentPadding }),
    nameOf: p.rowLabel ?? ((row) => textOf(title.value?.(row)) || String(rowKey(row))),
  };
};

/**
 * A table that people can sort, search, filter, select from, and arrange as they like. It stays a real table for screen
 * readers, also with thousands of rows, of which only those near the screen are on the page. On narrow screens every
 * row becomes a card.
 *
 *   DataTable({
 *     caption: "Members", rows: members, rowKey: (m) => m.id, searchable: true, selectable: true,
 *     columns: [
 *       { id: "name", header: "Name", value: (m) => m.name, pin: "start", width: 200 },
 *       { id: "joined", header: "Joined", value: (m) => m.joined, descendingFirst: true, cell: (m) => formatDate(m.joined) },
 *     ],
 *   });
 *
 * To only show rows, and sort them by a column at most, a Table is enough, and much less to download.
 *
 * Shift with a header sorts by several columns, Shift with a checkbox selects a range. Headers and rows stay for as long
 * as the props are the same objects, so keep `columns` in remember() when there are many rows.
 */
export const DataTable = <T>(props: DataTableProps<T>): void => {
  usePlateCss();
  useSortCss();
  useTableCss();
  const given: DataTableProps<T> = { ...props, ...lookFor("dataTable", props) };
  const cardsBelow = given.cardsBelow ?? DEFAULT_CARDS_BELOW;
  if (cardsBelow) useCardCss(cardsBelow);
  const own = rememberDataTableState();
  const state = given.state ?? own;
  const c = rememberContext(given, state);
  const { p, labels, matching, isServer } = c;
  const loading = p.loading ?? false;
  const showsPlaceholders = rememberDelayedVisible(loading && !p.rows.length).value;
  const isNarrowed = Boolean(state.search.trim()) || state.activeFilterCount > 0;

  DisposableEffect(state, () => state.tellSort());
  TellQuery(c);
  Element("div", {
    modifier: Modifier.fillMaxWidth().css({ display: "flex", "flex-direction": "column", gap: "12px" }).then(p.modifier),
    attrs: { "data-k-dt": state.density, "data-k-dt-cards": cardsBelow || null },
  }, () => {
    TableToolbar(c);
    if (p.selectable) SelectionBar(c);
    const total = isServer ? c.totalItems : matching.length;
    Announcement(showsPlaceholders ? labels.loading : typeof p.failed === "string" ? p.failed : isNarrowed && !loading ? labels.results(total) : "");
    Element("div", { modifier: Modifier.fillMaxWidth().position("relative"), attrs: { "aria-busy": loading ? "true" : null } }, () => {
      PlateRefreshLine(loading && p.rows.length > 0, labels.loading);
      TableFrame(c, showsPlaceholders, isNarrowed, loading);
    });
    if (p.pagination) Pages(c);
  });
};

const Pages = <T>({ p, state, matching }: TableContext<T>): void => {
  const { pagination } = p;
  if (isServerPaging(pagination)) {
    const { sort: _, onSortChange: __, ...paging } = pagination;
    return Pagination({ ...paging, modifier: p.parts?.pagination });
  }
  const { labels, pageSizes } = pagination!;
  Pagination({
    page: state.page, pageSize: state.pageSize, totalItems: matching.length, labels, pageSizes, modifier: p.parts?.pagination,
    onPageChange: (page) => state.setPage(page), onPageSizeChange: (size) => state.setPageSize(size),
  });
};

/** On its own, so typing does not wait for it. */
const TellQuery = <T>(c: TableContext<T>): void => {
  const query = queryOf(c);
  const text = JSON.stringify(query);
  const latest = rememberUpdatedState(c.p.onQueryChange);
  const last = remember(() => ({ text: JSON.stringify({ search: "", filters: {}, sort: c.sort }), search: "" }));
  DisposableEffect(text, () => {
    if (text === last.text) return;
    const tell = () => {
      Object.assign(last, { text, search: query.search });
      latest.value?.(query);
    };
    if (query.search === last.search) return tell();
    const timer = setTimeout(tell, SEARCH_DELAY);
    return () => clearTimeout(timer);
  });
};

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

const TableFrame = <T>(c: TableContext<T>, showsPlaceholders: boolean, isNarrowed: boolean, loading: boolean): void => {
  const { p, state, tools, rows, isGrid } = c;
  const hidden = p.columns.filter((column) => isHidden(state, column)).map((column) => column.id).join("\n");
  const layOut = (widths: Readonly<Record<string, number>>) => layOutColumns(p.columns, { hidden: (column) => isHidden(state, column), widths, tools, hasMenu: p.hasColumnMenu });
  // Without the widths, so dragging one does not run every row again.
  const { columns } = remember(p.columns, hidden, tools.join(), () => layOut({}));
  const { columns: placed, minWidth, isFixed } = layOut(state.widths);
  const insets = Object.fromEntries(placed.flatMap((column, i) => (column.pin ? [[`--k-dt-inset-${i}`, `${column.inset}px`]] : [])));
  const hasFooter = rows.length > 0 && columns.some((x) => x.column?.footer);

  let box = Modifier.attrs({ "data-k-dt-box": p.maxHeight === undefined ? "wide" : "tall", "data-k-table": "", "data-k-valign": p.verticalAlign ?? "middle" })
    .attach(fitWatcher).css(tableColors(fittingColors(p.colors)));
  if (p.maxHeight !== undefined) box = box.css({ "max-height": px(p.maxHeight) });
  box = box.overrideWith(lookModifier({ shape: p.shape, textStyle: p.textStyle })).overrideWith(p.parts?.frame);
  let table = Modifier.style({ width: isFixed ? `${minWidth}px` : "100%", "min-width": `${minWidth}px`, ...insets });
  if (isGrid) table = table.attach(gridKeys({ layout: c.layout, rows: c.entries?.length ?? rows.length, columns: columns.length }));

  Element("div", { modifier: box, attrs: { role: "region", "aria-label": p.caption, tabindex: isGrid ? -1 : 0 } }, () => {
    Element("table", {
      modifier: table,
      attrs: {
        role: isGrid ? "grid" : "table", "aria-rowcount": c.entries ? -1 : c.totalItems + 1, "aria-multiselectable": isGrid && p.selectable ? "true" : null, tabindex: isGrid ? 0 : null,
      },
    }, () => {
      Element("caption", { modifier: p.hideCaption ? visuallyHidden : p.parts?.caption, text: p.caption });
      Element("colgroup", {}, () => {
        for (const { id, width } of placed) key(id, () => Element("col", { modifier: width === null ? undefined : Modifier.style({ width: `${width}px` }) }));
      });
      TableHead(c, columns);
      const isEmpty = !rows.length || Boolean(p.failed);
      if (isEmpty) Element("tbody", { attrs: { role: "rowgroup" } }, () => InsteadOfRows(c, columns.length, showsPlaceholders, isNarrowed, loading));
      else TableBody(c, columns);
      if (hasFooter && !isEmpty) TableFooter(c, columns);
    });
  });
};

const InsteadOfRows = <T>(c: TableContext<T>, columns: number, showsPlaceholders: boolean, isNarrowed: boolean, loading: boolean): void => {
  const { p, state, labels } = c;
  const pageSize = isServerPaging(p.pagination) ? p.pagination.pageSize : p.pagination ? state.pageSize : 5;
  if (showsPlaceholders) return PlaceholderRows(p.loadingRows ?? Math.min(10, pageSize), columns, c.padding);
  if (loading) return;
  const { failed } = p;
  if (failed) {
    return EmptyRow(typeof failed === "function" ? failed : () => FailedNotice({ text: failed, retryLabel: labels.retry, onRetry: p.onRetry }), columns);
  }
  if (isNarrowed) EmptyRow(labels.noMatches, columns);
  else if (p.empty !== undefined) EmptyRow(p.empty, columns);
};

const TableFooter = <T>(c: TableContext<T>, columns: ReturnType<typeof layOutColumns<T>>["columns"]): void => {
  Element("tfoot", { attrs: { role: "rowgroup" } }, () => Element("tr", { modifier: c.p.parts?.footer, attrs: { role: "row" } }, () => {
    columns.forEach((placed, i) => key(placed.id, () => {
      const { column } = placed;
      Element("td", {
        modifier: cellBase(placed, i, c.padding).overrideWith(c.p.parts?.cell).overrideWith(column?.footerModifier),
        attrs: { role: c.isGrid ? "gridcell" : "cell", "data-k-tool": column ? null : "", "data-label": column?.footer ? column.header : null },
      }, () => {
        const text = column?.footer?.(c.matching);
        if (text !== undefined) Text(text);
      });
    }));
  }));
};

