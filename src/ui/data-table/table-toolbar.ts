import { key, remember, rememberId, mutableStateOf, Alignment, Arrangement, Modifier, Element, ExpandableContent, Column, Row, Box, Icon, type DataTableScope, type TableDensity } from "../../framework.ts";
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
import { PageCheckbox } from "./page-checkbox.ts";
import type { DataTableProps } from "./types.ts";

const LENS = ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14", "M16 16l4.5 4.5"];
const ICONS = { filters: "M4 6h16M7 12h10M10 18h4", view: "M4 5h16v14H4zM10 5v14M15 5v14", export: "M12 4v11M7 11l5 5 5-5M5 20h14" };

/** The key stays down while what it opened is there. */
const whileOpen = (isOpen: boolean) => (isOpen ? Modifier.css(PRESSED) : Modifier);

/** Search, filters, columns, and the file, above the table. Nothing is there when the table has none of these. */
export const TableToolbar = <T>(p: DataTableProps<T>, table: DataTableScope<T>): void => {
  const { state, labels, columns, exportRows } = table;
  const filtered = columns.filter((column) => column.filter);
  const isOpen = remember(() => mutableStateOf(false));
  const panelId = rememberId("filters");
  const count = state.activeFilterCount;

  if (p.searchable || filtered.length || p.hasViewMenu || exportRows || p.toolbar) {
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
      if (p.hasViewMenu) ViewMenu(table);
      if (exportRows) Button({ variant: "outlined", leadingIcon: () => Icon(ICONS.export, { size: 18 }), onClick: exportRows }, () => Text(labels.export));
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
};

const ViewMenu = <T>({ columnChoices, state, labels }: DataTableScope<T>): void => {
  const isOpen = remember(() => mutableStateOf(false));
  Box(() => {
    Button({
      variant: "outlined", onClick: () => { isOpen.value = !isOpen.value; }, leadingIcon: () => Icon(ICONS.view, { size: 18 }),
      modifier: whileOpen(isOpen.value).attrs({ "aria-haspopup": "dialog", "aria-expanded": String(isOpen.value) }),
    }, () => Text(labels.view));
    Popup({ expanded: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, label: labels.view, align: "end" }, () => {
      Column({ modifier: Modifier.widthIn({ min: 220 }), verticalArrangement: Arrangement.spacedBy(12) }, () => {
        Element("fieldset", { modifier: Modifier.css({ display: "grid" }) }, () => {
          Text(labels.columns, { as: "legend", style: Typography.label });
          for (const { column, isShown, enabled, onShownChange } of columnChoices) {
            key(column.id, () => Checkbox({
              label: column.header, checked: isShown, enabled, onCheckedChange: onShownChange,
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

/** Cards have no headers to press, so sorting and "select all" move here. */
export const CardControls = <T>(p: DataTableProps<T>, { labels, sort, setSort, sortChoices: choices, pageCheckbox }: DataTableScope<T>): void => {
  const [first] = sort;
  Row({ modifier: Modifier.fillMaxWidth(), wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
    if (p.selectable) PageCheckbox(pageCheckbox, false);
    if (!choices.length) return;
    Select({
      label: labels.sortBy, options: choices, placeholder: first ? undefined : "–", value: first ? `${first.descending ? "-" : ""}${first.column}` : "", modifier: Modifier.css({ flex: "1 1 220px", width: "auto" }),
      onValueChange: (value) => {
        const choice = choices.find((x) => x.value === value);
        setSort(choice ? [{ column: choice.column, descending: choice.descending }] : []);
      },
    });
  });
};
