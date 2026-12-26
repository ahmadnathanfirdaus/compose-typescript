import { copyText } from "../../device/copy-text.ts";
import { rememberLocale } from "../../i18n/locale.ts";
import type { LazyLayout } from "../../lazy/lazy-layout.ts";
import { rememberLazyListState } from "../../lazy/lazy-list-state.ts";
import type { LazyItemKey } from "../../lazy/types.ts";
import { saveBlob } from "../../network/download.ts";
import { pageCountOf } from "../../paging/page-numbers.ts";
import type { SortOrder } from "../../paging/remember-pagination.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf, type MutableState } from "../../runtime/state.ts";
import { Modifier } from "../../style/modifier.ts";
import { toggleableStateOf } from "../choice/checkbox.ts";
import type { BasicDataTableProps } from "./basic-data-table.ts";
import { layOutColumns } from "./column-layout.ts";
import { arrangeColumns } from "./column-order.ts";
import { toClipboardText, toCsv } from "./csv.ts";
import { rememberDataTableLabels, type DataTableLabels } from "./data-table-labels.ts";
import type { DataTableScope, DataTableSelectionTools } from "./data-table-scope.ts";
import type { DataTableState } from "./data-table-state.ts";
import { FadingGroups } from "./fading-groups.ts";
import { entriesOf, groupsOf, type TableEntry } from "./row-groups.ts";
import { isSelected } from "./selection.ts";
import { canSort, filterRows, searchRows, sortRows, textOf } from "./table-query.ts";
import type { DataColumn, DataTableBehavior, DataTableQuery, ServerPaging } from "./types.ts";

export const SELECT = "\u0000select";
export const DETAILS = "\u0000details";

/** What the parts of one table share. A new one is made when rows, columns, or the order change. */
export interface TableContext<T> extends DataTableScope<T> {
  /** `columns` are in the order that people gave them. */
  p: BasicDataTableProps<T>;
  layout: LazyLayout;
  fading: FadingGroups;
  keys: readonly LazyItemKey[];
  /** Rows before this page. */
  before: number;
  isGrid: boolean;
  /** Rows and the heads of groups, or null for rows without groups. */
  entries: readonly TableEntry<T>[] | null;
  tools: readonly string[];
  /** The column that names the rows. It stays the same one wherever people put it. */
  titleId: string | undefined;
  nameOf: (row: T) => string;
  /** Goes up with every copy, to say it again. */
  copies: MutableState<number>;
}

const wordsFor = <T>(p: BasicDataTableProps<T>): (keyof DataTableLabels)[] => [
  ...(p.loading !== undefined ? ["loading"] as const : []),
  ...(p.columns.some((c) => c.filter) ? ["noMatches", "results"] as const : []),
  ...(p.cardControls && p.cardsBelow !== false && p.columns.some(canSort) ? ["ascending", "descending"] as const : []),
  ...(p.selectable ? ["selectRow", "selectPage"] as const : []),
  ...(p.selectable && p.selectionBar ? ["selected"] as const : []),
  ...(p.rowDetails ? ["details"] as const : []),
  ...(p.columnMenu ? ["columnMenu"] as const : []),
  ...(p.columnMenu && p.columns.some((c) => c.movable !== false) ? ["moveToStart", "moveToEnd", "columnMoved"] as const : []),
  ...(p.columnMenu && p.columns.some((c) => c.pinnable !== false) ? ["pinToStart", "pinToEnd", "unpin"] as const : []),
  ...(p.columnMenu && p.columns.some((c) => c.hideable !== false) ? ["hideColumn"] as const : []),
  ...(p.columnMenu && p.columns.some((c) => c.groupable) ? ["groupBy", "ungroup"] as const : []),
];

export const isServerPaging = (paging: DataTableBehavior<never>["pagination"]): paging is Omit<ServerPaging, "labels"> => paging !== undefined && "page" in paging;
export const isHidden = <T>(state: DataTableState, column: DataColumn<T>): boolean => state.hidden[column.id] ?? column.initiallyHidden ?? false;
export const queryOf = <T>({ state, sort }: DataTableScope<T>): DataTableQuery => ({ search: state.search, filters: state.filters, sort });

/** What can be done with the rows that are chosen now. */
export const selectionToolsOf = <T>(c: TableContext<T>): DataTableSelectionTools<T> => {
  const { state, matching, totalItems, isServer, selection, selectedCount: count, p, locale } = c;
  return {
    ...selection, count, totalItems,
    selectAll: count < totalItems ? () => (isServer ? state.selectEverything() : state.selectRows(matching.map(p.rowKey))) : null,
    // Rows that only the server knows cannot be copied from here.
    copy: selection.rows.length !== count ? null : async () => {
      await copyText(toClipboardText(selection.rows, c.visibleColumns, locale));
      c.copies.value++;
    },
  };
};

/** Searches, filters, sorts, and cuts out the page, unless a server does that. */
export const rememberTable = <T>(given: BasicDataTableProps<T>, state: DataTableState): TableContext<T> => {
  const { rows, pagination, rowKey } = given;
  const locale = rememberLocale();
  const labels = rememberDataTableLabels("BasicDataTable", given.labels, wordsFor(given));
  const { layout } = rememberLazyListState();
  const copies = remember(() => mutableStateOf(0));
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
  const closed = fading.hidden(state.closedGroups, p.animationSpec);
  const entries = remember(shown, keys, groups, [...closed].join("\n"), () => (groups ? entriesOf(shown, keys, grouped!, groups, closed) : null));

  const title = given.columns.find((c) => !isHidden(state, c)) ?? given.columns[0];
  const totalItems = server ? server.totalItems : matching.length;
  const setSort = (next: readonly SortOrder[]) => (onSortChange ? onSortChange(next.at(-1) ?? null) : state.setSort(next));

  // What depends on the selection and on hidden columns is worked out when it is asked for, so only who shows it runs again.
  return {
    p, state, labels, locale, layout, fading, matching, columns, rows: shown, keys, entries, sort, setSort, totalItems, copies,
    tools: [...(p.selectable ? [SELECT] : []), ...(p.rowDetails ? [DETAILS] : [])],
    titleId: layOutColumns(given.columns, { hidden: (column) => isHidden(state, column), widths: {}, tools: [] }).columns[0]?.id,
    before: server ? (server.page - 1) * server.pageSize : isCut ? (page - 1) * pageSize : 0, isServer: server !== null,
    isGrid: (p.navigation ?? (columns.some((c) => c.interactive) ? "grid" : "table")) === "grid",
    nameOf: p.rowLabel ?? ((row) => textOf(title.value?.(row)) || String(rowKey(row))),

    get visibleColumns() { return columns.filter((c) => !isHidden(state, c)); },
    get columnChoices() {
      const { visibleColumns } = this;
      return columns.filter((c) => c.hideable !== false).map((column) => {
        const isShown = visibleColumns.includes(column);
        return { column, isShown, enabled: !isShown || visibleColumns.length > 1, onShownChange: (next: boolean) => state.setHidden(column.id, !next) };
      });
    },
    get sortChoices() {
      return columns.filter(canSort).flatMap((column) => [column.descendingFirst ?? false, !(column.descendingFirst ?? false)].map((descending) => ({
        value: `${descending ? "-" : ""}${column.id}`, label: (descending ? labels.descending : labels.ascending)(column.header), column: column.id, descending,
      })));
    },
    get paging() {
      if (!pagination) return null;
      if (server) {
        const { sort: _, onSortChange: __, ...paging } = server;
        return paging;
      }
      const { labels: words, pageSizes } = pagination;
      return {
        page, pageSize, totalItems, labels: words, pageSizes, onPageChange: (to: number) => state.setPage(to), onPageSizeChange: (size: number) => state.setPageSize(size),
      };
    },
    get pageCheckbox() {
      const { selection } = state;
      const status = toggleableStateOf(keys.map((k) => isSelected(selection, k)));
      return { state: status, label: labels.selectPage, enabled: keys.length > 0, isRow: false, onToggle: () => state.selectRows(keys, status !== "on", keys), modifier: Modifier };
    },
    get selection() {
      const { keys: chosen, isAll } = state.selection;
      const known = p.rows.filter((row) => isAll || chosen.has(rowKey(row)));
      return { keys: isAll ? known.map(rowKey) : [...chosen], rows: known, isAll, clear: () => state.clearSelection() };
    },
    get selectedCount() { return state.selection.isAll ? totalItems : state.selection.keys.size; },
    get exportRows() {
      const { onExport, exportFileName } = p;
      if (exportFileName === undefined && !onExport) return null;
      return () => {
        if (onExport) return onExport(queryOf(this));
        saveBlob(new Blob([toCsv(matching, this.visibleColumns, locale)], { type: "text/csv;charset=utf-8" }), `${exportFileName}.csv`);
      };
    },
  };
};
