import { key, remember, rememberId, mutableStateOf, Alignment, Arrangement, Modifier, Element, ExpandableContent, Column, Row, Box, Icon } from "../../framework.ts";
import { saveBlob } from "../../network/index.ts";
import { plate, PRESSED } from "../look/relief.ts";
import { Sizes, Typography } from "../theme/theme.ts";
import { Button } from "../button/button.ts";
import { SegmentedButton, SingleChoiceSegmentedButtonRow } from "../button/segmented-button.ts";
import { Checkbox, Select } from "../form/choice.ts";
import { TextField } from "../form/text-field.ts";
import { motionOf } from "../overlay/theme-speed.ts";
import { Popup } from "../overlay/popup.ts";
import { Text } from "../text/text.ts";
import { ColumnFilterField } from "./column-filter-field.ts";
import { toCsv } from "./csv.ts";
import type { TableDensity } from "./data-table-state.ts";
import { isHidden, queryOf, visibleColumns, type TableContext } from "./table-context.ts";
import { PageCheckbox } from "./table-head.ts";
import { canSort } from "./table-query.ts";

const LENS = ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14", "M16 16l4.5 4.5"];
const ICONS = { filters: "M4 6h16M7 12h10M10 18h4", view: "M4 5h16v14H4zM10 5v14M15 5v14", export: "M12 4v11M7 11l5 5 5-5M5 20h14" };

/** The key stays down while what it opened is there. */
const whileOpen = (isOpen: boolean) => (isOpen ? Modifier.css(PRESSED) : Modifier);

/** Search, filters, columns, and the file, above the table. Nothing is there when the table has none of these. */
export const TableToolbar = <T>(c: TableContext<T>): void => {
  const { p, state, labels } = c;
  const filtered = p.columns.filter((column) => column.filter);
  const hasExport = p.exportFileName !== undefined || p.onExport !== undefined;
  const isOpen = remember(() => mutableStateOf(false));
  const panelId = rememberId("filters");
  const count = state.activeFilterCount;

  if (p.searchable || filtered.length || p.hasViewMenu || hasExport || p.toolbar) {
    Row({ modifier: Modifier.fillMaxWidth().overrideWith(p.parts?.toolbar), wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      if (p.searchable) {
        Element("search", { modifier: Modifier.css({ flex: "1 1 220px", "min-width": "0", "max-width": "100%" }) }, () => TextField({
          label: labels.search, hideLabel: true, placeholder: labels.search, type: "search", value: state.search, onValueChange: (text) => state.setSearch(text),
          leadingIcon: () => Icon(LENS, { size: 20 }),
        }));
      }
      p.toolbar?.();
      if (filtered.length) {
        Button({
          variant: count ? "tonal" : "outlined", onClick: () => { isOpen.value = !isOpen.value; }, leadingIcon: () => Icon(ICONS.filters, { size: 18 }),
          modifier: whileOpen(isOpen.value).attrs({ "aria-expanded": String(isOpen.value), "aria-controls": isOpen.value ? panelId : undefined }),
        }, () => Text(count ? `${labels.filters} (${count})` : labels.filters));
      }
      if (p.hasViewMenu) ViewMenu(c);
      if (hasExport) {
        Button({
          variant: "outlined", leadingIcon: () => Icon(ICONS.export, { size: 18 }),
          onClick: () => {
            if (p.onExport) return p.onExport(queryOf(c));
            saveBlob(new Blob([toCsv(c.matching, visibleColumns(c), c.locale)], { type: "text/csv;charset=utf-8" }), `${p.exportFileName}.csv`);
          },
        }, () => Text(labels.export));
      }
    });
  }
  ExpandableContent(isOpen.value, () => {
    Column({
      modifier: plate().id(panelId).fillMaxWidth().padding(16).semantics({ role: "group", label: labels.filters }).overrideWith(p.parts?.filters),
      verticalArrangement: Arrangement.spacedBy(16),
    }, () => {
      Element("div", {
        modifier: Modifier.fillMaxWidth().css({ display: "grid", gap: "16px", "grid-template-columns": "repeat(auto-fill, minmax(min(100%, 240px), 1fr))", "align-items": "start" }),
      }, () => {
        for (const column of filtered) {
          key(column.id, () => ColumnFilterField({ column, labels, value: state.filters[column.id], onChange: (value) => state.setFilter(column.id, value) }));
        }
      });
      // Always there, so it does not take the focus with it once nothing is filtered.
      Button({ variant: "text", onClick: () => state.clearFilters(), modifier: Modifier.css({ "margin-inline-start": "-16px" }) }, () => Text(labels.clearFilters));
    });
  }, { animationSpec: motionOf(p, "medium") });
  if (p.cardsBelow !== false && (p.selectable || p.columns.some(canSort))) {
    Element("div", { attrs: { "data-k-dt-card-only": "" } }, () => CardControls(c));
  }
};

const ViewMenu = <T>({ p, state, labels }: TableContext<T>): void => {
  const isOpen = remember(() => mutableStateOf(false));
  const shown = p.columns.filter((column) => !isHidden(state, column));
  Box(() => {
    Button({
      variant: "outlined", onClick: () => { isOpen.value = !isOpen.value; }, leadingIcon: () => Icon(ICONS.view, { size: 18 }),
      modifier: whileOpen(isOpen.value).attrs({ "aria-haspopup": "dialog", "aria-expanded": String(isOpen.value) }),
    }, () => Text(labels.view));
    Popup({ expanded: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, label: labels.view, align: "end" }, () => {
      Column({ modifier: Modifier.widthIn({ min: 220 }), verticalArrangement: Arrangement.spacedBy(12) }, () => {
        Element("fieldset", { modifier: Modifier.css({ display: "grid" }) }, () => {
          Text(labels.columns, { as: "legend", style: Typography.label });
          for (const column of p.columns) {
            if (column.hideable === false) continue;
            const isShown = shown.includes(column);
            key(column.id, () => Checkbox({
              label: column.header, checked: isShown, enabled: !isShown || shown.length > 1, onCheckedChange: (on) => state.setHidden(column.id, !on),
              modifier: Modifier.heightIn({ min: Sizes.control }),
            }));
          }
        });
        Text(labels.density, { style: Typography.label });
        SingleChoiceSegmentedButtonRow({ label: labels.density }, () => {
          for (const density of ["comfortable", "compact"] satisfies TableDensity[]) {
            key(density, () => SegmentedButton({ selected: state.density === density, onClick: () => state.setDensity(density) }, () => Text(labels[density])));
          }
        });
      });
    });
  });
};

/** Cards have no headers to press, so sorting and "select all" move here. CSS decides when they show. */
const CardControls = <T>(c: TableContext<T>): void => {
  const { p, labels, sort } = c;
  const choices = p.columns.filter(canSort).flatMap((column) => [column.descendingFirst ?? false, !(column.descendingFirst ?? false)].map((descending) => ({
    value: `${descending ? "-" : ""}${column.id}`, label: (descending ? labels.descending : labels.ascending)(column.header), column: column.id, descending,
  })));
  const [first] = sort;
  Row({ modifier: Modifier.fillMaxWidth(), wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
    if (p.selectable) PageCheckbox(c, false);
    if (!choices.length) return;
    Select({
      label: labels.sortBy, options: choices, placeholder: first ? undefined : "–", value: first ? `${first.descending ? "-" : ""}${first.column}` : "", modifier: Modifier.css({ flex: "1 1 220px", width: "auto" }),
      onValueChange: (value) => {
        const choice = choices.find((x) => x.value === value);
        c.onSort(choice ? [{ column: choice.column, descending: choice.descending }] : []);
      },
    });
  });
};
