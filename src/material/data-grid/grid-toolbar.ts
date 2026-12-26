import { Element, key, Modifier, type Content, type DataTableScope, type ModifierChain, type MutableState, type TableDensity } from "../../framework.ts";
import { Badge } from "../badge/index.ts";
import { Button } from "../button/button.ts";
import { IconButton } from "../button/icon-button.ts";
import { Checkbox } from "../choice/index.ts";
import { Divider } from "../divider/index.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { Popover } from "../popover/popover.ts";
import { Select } from "../select/index.ts";
import { TextField } from "../text-field/index.ts";
import { Colors, denseHeight, FontWeights } from "../theme/theme.ts";
import { ToggleButton, ToggleButtonGroup } from "../toggle-button/index.ts";
import { Tooltip } from "../tooltip/index.ts";
import { Typography } from "../typography/typography.ts";
import { FilterField } from "./filter-fields.ts";
import { COLUMNS, DOWNLOAD, FILTERS, SEARCH } from "./glyphs.ts";
import type { DataGridLabels } from "./grid-words.ts";
import type { DataGridProps } from "./types.ts";

export type OpenPanel = "columns" | "filters" | "search" | null;
export interface GridTools<T> {
  p: DataGridProps<T>;
  labels: DataGridLabels;
  /** What is open, which the menu of a column can change too. */
  panel: MutableState<OpenPanel>;
}

const small = (icon: string): void => SvgIcon(icon, { fontSize: "small" });
/** Internal: what the toolbar has to offer. */
export const toolsOf = <T>({ p }: GridTools<T>) => ({
  columns: !p.disableColumnSelector && (p.columns.some((c) => c.hideable !== false) || !p.disableDensitySelector), filters: p.columns.some((c) => c.filter), file: p.exportFileName !== undefined || p.onExport !== undefined,
  search: !p.disableQuickFilter && p.columns.some((c) => c.value && c.searchable !== false),
});

/** A button with a name that shows below the pointer, and what it opens. */
const Tool = (label: string, icon: Content, onClick: () => void, opened?: { isOpen: boolean; onDismiss: () => void; look?: ModifierChain; content: Content }): void => {
  Element("span", { modifier: Modifier.css({ position: "relative", display: "inline-flex" }) }, () => {
    const says = opened ? Modifier.attrs({ "aria-haspopup": "dialog", "aria-expanded": String(opened.isOpen) }) : Modifier;
    Tooltip({ title: label }, () => IconButton({ contentDescription: label, onClick, modifier: says }, icon));
    if (opened) {
      const panel = Modifier.css({ "max-width": "min(360px, calc(100vw - 32px))" }).overrideWith(opened.look);
      Popover({ open: opened.isOpen, onDismissRequest: opened.onDismiss, contentDescription: label, placement: "bottom-end", modifier: panel }, opened.content);
    }
  });
};
const Between = (): void => Divider({ orientation: "vertical", modifier: Modifier.css({ height: "20px", margin: "0 4px" }) });

/** Above the grid: its name, and buttons for the columns, the filters, the file, and the search. */
export const GridToolbar = <T>(tools: GridTools<T>, table: DataTableScope<T>): void => {
  const { p, labels, panel } = tools;
  const { state, exportRows } = table;
  const { columns, filters, file, search } = toolsOf(tools);
  const toggle = (which: OpenPanel) => () => { panel.value = panel.value === which ? null : which; };
  const close = () => { panel.value = null; };
  const open = panel.value;
  const bar = Modifier.css({
    display: "flex", "flex-wrap": "wrap", "align-items": "center", "justify-content": "flex-end", gap: "2px", padding: "6px", "box-sizing": "border-box", "min-height": denseHeight(52, 2), "border-bottom": "1px solid var(--m-grid-line)",
  }).color("var(--m-grid-text)");
  Element("div", { modifier: bar.overrideWith(p.parts?.toolbar) }, () => {
    if (p.showCaption) Typography(p.caption, { variant: "body1", as: "span", modifier: Modifier.css({ "font-weight": FontWeights.medium, "margin-inline": "10px auto" }).attr("aria-hidden", "true") });
    if (p.toolbar) Element("div", { modifier: Modifier.css({ display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: "8px", ...(!p.showCaption && { "margin-inline-end": "auto" }) }) }, p.toolbar);
    if (columns) Tool(labels.columns, () => small(COLUMNS), toggle("columns"), { isOpen: open === "columns", onDismiss: close, look: p.parts?.panel, content: () => ColumnsPanel(tools, table) });
    if (filters) {
      const icon = () => Badge({ variant: "dot", color: "primary", invisible: !state.activeFilterCount }, () => small(FILTERS));
      Tool(labels.filters, icon, toggle("filters"), { isOpen: open === "filters", onDismiss: close, look: p.parts?.panel, content: () => FiltersPanel(tools, table) });
    }
    if (exportRows && file) {
      if (columns || filters) Between();
      Tool(labels.export, () => small(DOWNLOAD), exportRows);
    }
    if (!search) return;
    if (columns || filters || exportRows) Between();
    if (open !== "search" && !state.search) return Tool(labels.search, () => small(SEARCH), toggle("search"));
    // It goes away again when people leave it empty.
    Element("search", { modifier: Modifier.css({ flex: "0 1 260px", "min-width": "0" }) }, () => TextField({
      label: labels.search, hiddenLabel: true, placeholder: labels.search, type: "search", size: "small", fullWidth: true, autofocus: open === "search", value: state.search, onValueChange: (text) => state.setSearch(text),
      onBlur: () => { if (panel.value === "search") close(); }, startAdornment: () => small(SEARCH),
    }));
  });
};

/** Which columns there are, and how high the rows are. */
const ColumnsPanel = <T>({ p, labels }: GridTools<T>, { columnChoices, state }: DataTableScope<T>): void => {
  Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column", "min-width": "240px" }) }, () => {
    Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column", "align-items": "flex-start", padding: "8px 8px 8px 12px" }).attrs({ role: "group", "aria-label": labels.columns }) }, () => {
      for (const { column, isShown, enabled, onShownChange } of columnChoices) {
        key(column.id, () => Checkbox({ label: column.header, size: "small", contentPadding: 6, checked: isShown, enabled, onCheckedChange: onShownChange, textStyle: { fontSize: "0.875rem" } }));
      }
    });
    Divider();
    Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", "justify-content": "space-between", gap: "8px", padding: "8px" }) }, () => {
      if (!p.disableDensitySelector) {
        ToggleButtonGroup({ exclusive: true, required: true, size: "small", contentDescription: labels.density, value: state.density, onValueChange: (density) => state.setDensity(density as TableDensity) }, () => {
          for (const density of ["comfortable", "compact"] as const) key(density, () => ToggleButton({ value: density, textStyle: { fontSize: "0.75rem" }, contentPadding: { horizontal: 8, vertical: 4 } }, () => Typography(labels[density])));
        });
      }
      Button({ size: "small", modifier: Modifier.css({ "margin-inline-start": "auto" }), onClick: () => state.showView({ order: [], pins: {}, hidden: {}, widths: {} }) }, () => Typography(labels.resetColumns));
    });
  });
};

/** One field for every column that can be filtered. */
const FiltersPanel = <T>({ labels }: GridTools<T>, { columns, state }: DataTableScope<T>): void => {
  Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column", gap: "16px", width: "320px", "max-width": "100%", "box-sizing": "border-box", padding: "16px" }) }, () => {
    for (const column of columns.filter((c) => c.filter)) key(column.id, () => FilterField({ column, labels, value: state.filters[column.id], onChange: (value) => state.setFilter(column.id, value) }));
    // Always there, so it does not take the focus with it once nothing is filtered.
    Button({ size: "small", modifier: Modifier.css({ "align-self": "flex-start" }), onClick: () => state.clearFilters() }, () => Typography(labels.clearFilters));
  });
};

/** Cards have no heads to press, so the order and the checkbox for all of them are above them. */
export const CardControls = <T>({ p, labels }: GridTools<T>, { sort, setSort, sortChoices: choices, pageCheckbox: all }: DataTableScope<T>): void => {
  const [first] = sort;
  Element("div", { modifier: Modifier.css({ display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: "12px", padding: "12px 16px", "border-bottom": "1px solid var(--m-grid-line)" }).color(Colors.textPrimary) }, () => {
    if (p.selectable) Checkbox({ label: all.label, enabled: all.enabled, checked: all.state === "on", indeterminate: all.state === "indeterminate", onCheckedChange: all.onToggle });
    if (!choices.length) return;
    Select({
      label: labels.sortBy, size: "small", options: choices, value: first ? `${first.descending ? "-" : ""}${first.column}` : "", modifier: Modifier.css({ flex: "1 1 180px" }),
      onValueChange: (value) => {
        const choice = choices.find((x) => x.value === value);
        setSort(choice ? [{ column: choice.column, descending: choice.descending }] : []);
      },
    });
  });
};
