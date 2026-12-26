import { BasicDataTable, Icon, Modifier, visuallyHidden, type DataTableLabels } from "../../framework.ts";
import { rememberDataTableLabels } from "../../building-blocks/index.ts";
import { IconButton } from "../button/button.ts";
import { Checkbox } from "../form/checkbox.ts";
import { LocalLoadingLabels } from "../loading/loading-labels.ts";
import { FailedNotice } from "../loading/notices.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import { motionOf } from "../overlay/theme-speed.ts";
import { Pagination, type PaginationProps } from "../paging/pagination.ts";
import { fittingColors } from "../table/fitting-colors.ts";
import { SortArrow, useSortCss } from "../table/sort-head.ts";
import { tableColors, usePlateCss } from "../table/table-css.ts";
import { emptyCell, PlaceholderText, PlateRefreshLine } from "../table/table-parts.ts";
import { Text } from "../text/text.ts";
import { Colors, Motion } from "../theme/theme.ts";
import { ColumnMenu } from "./column-menu.ts";
import { GroupHeader } from "./group-header.ts";
import { PageCheckbox, tool } from "./page-checkbox.ts";
import { SelectionBar } from "./selection-bar.ts";
import { useCardLookCss, useTableLookCss } from "./table-css.ts";
import { CardControls, TableToolbar } from "./table-toolbar.ts";
import type { DataTableProps } from "./types.ts";

const DEFAULT_CARDS_BELOW = 600;

const wordsFor = <T>(p: DataTableProps<T>): (keyof DataTableLabels)[] => {
  const filters = p.columns.flatMap((c) => (c.filter ? [c.filter] : []));
  const canSort = p.columns.some((c) => c.sortable !== false && (c.value || c.compare));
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
    ...(p.cardsBelow !== false && canSort ? ["sortBy", "ascending", "descending"] as const : []),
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
  const p: DataTableProps<T> = { ...props, ...lookFor("dataTable", props) };
  const { parts = {}, rowModifier, cardsBelow = DEFAULT_CARDS_BELOW } = p;
  const { loading, retry } = LocalLoadingLabels.current;
  const labels = rememberDataTableLabels("DataTable", p.labels, wordsFor(p), { loading, retry });
  const frame = Modifier.attrs({ "data-k-table": "", "data-k-valign": p.verticalAlign ?? "middle" }).css(tableColors(fittingColors(p.colors)))
    .overrideWith(lookModifier({ shape: p.shape, textStyle: p.textStyle })).overrideWith(parts.frame);

  BasicDataTable<T>({
    caption: p.caption, columns: p.columns, rows: p.rows, rowKey: p.rowKey, labels, state: p.state, pagination: p.pagination, onQueryChange: p.onQueryChange,
    selectable: p.selectable, rowDetails: p.rowDetails, rowLabel: p.rowLabel, exportFileName: p.exportFileName, onExport: p.onExport, loading: p.loading ?? false, loadingRows: p.loadingRows,
    empty: p.empty, failed: p.failed, maxHeight: p.maxHeight, cardsBelow, navigation: p.navigation, lazyFrom: p.lazyFrom,
    animationSpec: motionOf(p, "fast"), detailsAnimationSpec: motionOf(p, "medium"),

    modifier: Modifier.css({ gap: "12px" }).then(p.modifier), frameModifier: frame, captionModifier: p.hideCaption ? visuallyHidden : parts.caption,
    headerModifier: parts.head, headerCellModifier: parts.headCell, sortButtonModifier: parts.sortButton, cellModifier: parts.cell, groupModifier: parts.group, footerModifier: parts.footer,
    contentModifier: p.contentPadding === undefined ? undefined : lookModifier({ contentPadding: p.contentPadding }), noticeModifier: emptyCell,
    rowModifier: rowModifier ? (row, state) => (parts.row ?? Modifier).overrideWith(rowModifier(row, state)) : parts.row,

    toolbar: (table) => TableToolbar(p, table),
    cardControls: (table) => CardControls(p, table),
    selectionBar: (selection) => SelectionBar(p, labels, selection),
    pages: ({ paging }) => Pagination({ ...(paging as PaginationProps), modifier: parts.pagination }),
    text: (text) => Text(text),
    checkbox: (box) => (box.isRow
      ? Checkbox({ checked: box.state === "on", label: box.label, hideLabel: true, modifier: tool.then(box.modifier), onCheckedChange: box.onToggle })
      : PageCheckbox(box, true)),
    headerContent: ({ name, canSort, sorted, position }) => {
      name();
      if (!canSort) return;
      SortArrow(sorted !== null);
      if (position !== null) Text(position, { color: Colors.muted });
    },
    columnMenu: p.hasColumnMenu ? ColumnMenu : undefined,
    detailsButton: ({ label, isOpen, onClick, modifier }) => IconButton({ contentDescription: label, onClick, modifier }, () =>
      Icon("M6 9l6 6 6-6", { size: 20, modifier: Modifier.css({ rotate: isOpen ? "180deg" : "0deg" }).transition(`rotate ${Motion.fast} ease-out`) })),
    groupHeader: (group) => GroupHeader(labels, group),
    failure: (text) => FailedNotice({ text, retryLabel: labels.retry, onRetry: p.onRetry }),
    placeholder: PlaceholderText,
    refreshIndicator: () => PlateRefreshLine(true, labels.loading),
  });
  // After those of the table itself, so they win where both say something.
  useTableLookCss();
  if (cardsBelow) useCardLookCss(cardsBelow);
};
