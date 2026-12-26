import { BasicDataTable, Element, Modifier, mutableStateOf, remember, visuallyHidden, type DataTableCheckbox, type DataTableDetailsButton, type DataTableGroup, type DataTableHeader, type ModifierChain } from "../../framework.ts";
import { rememberDataTableLabels } from "../../building-blocks/index.ts";
import { Alert } from "../alert/index.ts";
import { Button } from "../button/button.ts";
import { IconButton } from "../button/icon-button.ts";
import { Checkbox } from "../choice/index.ts";
import { onlyGiven } from "../form/control-message.ts";
import { DOWN, DROP_DOWN } from "../form/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import { LinearProgress } from "../progress/index.ts";
import { Skeleton } from "../skeleton/index.ts";
import { SortArrow } from "../table/table-sort-label.ts";
import { Colors, createTransition, Shape } from "../theme/theme.ts";
import { themeMotion } from "../transitions/theme-motion.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { Typography, variantModifier } from "../typography/typography.ts";
import { ColumnMenu } from "./column-menu.ts";
import { GridFooter, SelectionBar } from "./grid-footer.ts";
import { gridColors, useGridCardCss, useGridCss } from "./grid-css.ts";
import { CardControls, GridToolbar, type GridTools, type OpenPanel } from "./grid-toolbar.ts";
import { ENGLISH, type DataGridLabels } from "./grid-words.ts";
import type { DataGridProps } from "./types.ts";

const DEFAULT_CARDS_BELOW = 600;
const usualMotion = themeMotion("shorter");
const detailsMotion = themeMotion("standard");

const Tick = ({ state, label, enabled, onToggle, modifier }: DataTableCheckbox): void => Checkbox({
  contentDescription: label, enabled, checked: state === "on", indeterminate: state === "indeterminate", onCheckedChange: onToggle, modifier: modifier.attr("data-m-grid-tool", ""),
});
const HeadContent = <T>({ name, canSort, sorted, position }: DataTableHeader<T>): void => {
  name();
  if (!canSort) return;
  SortArrow({ active: sorted !== null, direction: sorted === "descending" ? "desc" : "asc" });
  if (position !== null) Typography(position, { variant: "caption", as: "span", color: "textSecondary" });
};
const DetailsButton = ({ label, isOpen, onClick, modifier }: DataTableDetailsButton): void => IconButton({ contentDescription: label, size: "small", onClick, modifier: modifier.attr("data-m-grid-tool", "") }, () =>
  SvgIcon(DOWN, { modifier: Modifier.css({ rotate: isOpen ? "180deg" : "0deg" }).transition(createTransition("rotate", { duration: "shortest" })) }));
const GroupHead = <T>(labels: DataGridLabels, { text, rows }: DataTableGroup<T>): void => {
  SvgIcon(DROP_DOWN, { modifier: Modifier.attr("data-m-grid-arrow", "").transition(createTransition("rotate", { duration: "shortest" })) });
  Element("span", { text: text || "\u2013" });
  Element("span", { modifier: Modifier.color(Colors.textSecondary), text: labels.groupCount?.(rows.length) ?? `(${rows.length})` });
};

/**
 * A table for data, which people sort, search, filter, select from, and arrange as they like:
 *
 *   DataGrid({
 *     caption: "Orders", rows: orders, rowKey: (order) => order.id, selectable: true, showToolbar: true, pagination: { pageSizes: [10, 25, 50] },
 *     columns: [
 *       { id: "customer", header: "Customer", value: (order) => order.customer, filter: { type: "text" } },
 *       { id: "total", header: "Total", align: "end", width: 140, value: (order) => order.total, cell: (order) => money(order.total), descendingFirst: true },
 *     ],
 *   });
 *
 * It stays a real `<table>` for screen readers, also with thousands of rows, of which only those near the screen are on the page. Below
 * 600px every row becomes a card. `state` from rememberDataTableState() reads and changes all of it, and keeps views with saveView() and
 * showView(). To only show rows, a Table is enough, and much less to download.
 *
 * Shift with a head sorts by several columns, and Shift with a checkbox selects a range. Keep `columns` in remember() when there are many rows.
 */
export const DataGrid = <T>(props: DataGridProps<T>): void => {
  const p = { ...props, ...lookFor("dataGrid", props) } as DataGridProps<T>;
  const { parts = {}, rowModifier, rowHeight, cardsBelow = DEFAULT_CARDS_BELOW, onRetry, empty } = p;
  const labels = { ...ENGLISH, ...rememberDataTableLabels("DataGrid", undefined, [], ENGLISH), ...onlyGiven(p.labels ?? {}) } as DataGridLabels;
  const panel = remember(() => mutableStateOf<OpenPanel>(null));
  const tools: GridTools<T> = { p, labels, panel };
  const usual = p.animationSpec === undefined;

  const root: ModifierChain = variantModifier("body2").css({
    // Rows that move below the corners are cut off there. Unlike "hidden", this lets the head stick to the page.
    overflow: "clip", border: "1px solid var(--m-grid-line)", "border-radius": Shape.borderRadius, "background-color": "var(--m-grid-area)", "box-sizing": "border-box", ...gridColors(p.colors),
    ...(typeof rowHeight === "number" && { "--m-grid-row": `${rowHeight}px` }),
  }).attrs({ "data-m-grid": "", "data-m-grid-wraps": rowHeight === "auto" ? "" : undefined });
  const hasBar = p.selectable && (p.selectionActions !== undefined || !p.pagination);

  InheritText(() => BasicDataTable<T>({
    caption: p.caption, columns: p.columns, rows: p.rows, rowKey: p.rowKey, labels, state: p.state, pagination: p.pagination, onQueryChange: p.onQueryChange, selectable: p.selectable, rowDetails: p.rowDetails,
    rowLabel: p.rowLabel, exportFileName: p.exportFileName, onExport: p.onExport, loading: p.loading ?? false, loadingRows: p.loadingRows, empty: empty ?? labels.noRows, failed: p.failed, maxHeight: p.maxHeight, cardsBelow,
    navigation: p.navigation, lazyFrom: p.lazyFrom, animationSpec: usual ? usualMotion : p.animationSpec, detailsAnimationSpec: usual ? detailsMotion : p.animationSpec,

    modifier: root.overrideWith(lookModifier({ shape: p.shape })).overrideWith(p.modifier),
    // Its outline would be cut off.
    frameModifier: Modifier.focus((at) => at.css({ "outline-offset": "-2px" })).overrideWith(lookModifier({ textStyle: p.textStyle })).overrideWith(parts.main), captionModifier: visuallyHidden,
    headerModifier: parts.columnHeaders, headerCellModifier: parts.columnHeader, cellModifier: parts.cell, groupModifier: parts.groupRow, footerModifier: parts.summary,
    contentModifier: p.contentPadding === undefined ? undefined : lookModifier({ contentPadding: p.contentPadding }), noticeModifier: Modifier.css({ "text-align": "center", height: "calc(2 * var(--m-grid-row))" }),
    rowModifier: rowModifier ? (row, state) => (parts.row ?? Modifier).overrideWith(rowModifier(row, state)) : parts.row,

    toolbar: p.showToolbar || p.toolbar || p.showCaption ? (table) => GridToolbar(p.showToolbar ? tools : { ...tools, p: { ...p, disableColumnSelector: true, disableQuickFilter: true, columns: [] } }, table) : undefined,
    cardControls: (table) => CardControls(tools, table),
    selectionBar: hasBar ? (selection) => SelectionBar(tools, selection) : undefined,
    pages: (table) => GridFooter(tools, table),
    text: (text) => Element("span", { text: String(text) }),
    checkbox: Tick, headerContent: HeadContent, columnMenu: p.disableColumnMenu ? undefined : (menu) => ColumnMenu(tools, menu), detailsButton: DetailsButton, groupHeader: (group) => GroupHead(labels, group),
    failure: (text) => Alert({ severity: "error", modifier: Modifier.css({ "text-align": "start", margin: "12px" }), action: onRetry && (() => Button({ size: "small", color: "inherit", onClick: onRetry }, () => Typography(labels.retry))) }, () => Typography(text)),
    // Not all equally long, and the same in exported HTML.
    placeholder: (row, column) => Skeleton({ width: `${45 + ((row * 17 + column * 23) % 40)}%`, modifier: Modifier.css({ display: "inline-block", "vertical-align": "middle" }) }),
    refreshIndicator: () => LinearProgress({ contentDescription: labels.loading, modifier: Modifier.position("absolute").css({ "inset-inline": "0", top: "var(--m-grid-top)", "z-index": "4" }) }),
  }));
  // After those of the table itself, so they win where both say something.
  useGridCss();
  if (cardsBelow) useGridCardCss(cardsBelow);
};
