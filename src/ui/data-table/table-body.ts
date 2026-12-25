import type { ElementRef } from "../../host/types.ts";
import { collectItems } from "../../lazy/lazy-items.ts";
import type { LazyConfig } from "../../lazy/lazy-layout.ts";
import { lazyAttachment } from "../../lazy/lazy-list.ts";
import { rowPlacer } from "../../lazy/lazy-placer.ts";
import type { LazyItemKey } from "../../lazy/types.ts";
import { key } from "../../runtime/composer.ts";
import { SideEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberId } from "../../runtime/remember.ts";
import { derivedStateOf } from "../../runtime/state.ts";
import { rememberSaveableStateHolder, type SaveableStateHolder } from "../../saveable/state-holder.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { Element } from "../element.ts";
import { choiceInput, choiceRow } from "../form/choice.ts";
import { Icon } from "../media/media.ts";
import { Text } from "../text/text.ts";
import type { PlacedColumn } from "./column-layout.ts";
import { isSelected } from "./selection.ts";
import { alignOf, pinOf } from "./table-head.ts";
import { SELECT, type TableContext } from "./table-context.ts";
import { textOf } from "./table-query.ts";

const DEFAULT_LAZY_FROM = 100;

export const TableBody = <T>(c: TableContext<T>, columns: readonly PlacedColumn<T>[]): void => {
  const { layout, rows, p } = c;
  const minimum = p.lazyFrom ?? DEFAULT_LAZY_FROM;
  const holder = rememberSaveableStateHolder();
  const tail = rememberElementRef();
  const placer = remember(() => rowPlacer(tail));
  const items = remember(rows, c.keys, () => collectItems((scope) => scope.items(rows, { key: (_, i) => c.keys[i] }, () => {})));
  const config: LazyConfig = {
    items, placer, axis: "vertical", isBoxed: false, initialCount: minimum, minimum, keepAll: false, isQuietWhenShort: true,
  };
  Element("tbody", {
    modifier: Modifier.attach(lazyAttachment(layout)).css(rows.length > minimum ? { "overflow-anchor": "none" } : {}), attrs: { role: "rowgroup" },
  }, () => TableRows({ c, columns, config, holder, tail }));
};

interface TableRowsProps<T> {
  c: TableContext<T>;
  columns: readonly PlacedColumn<T>[];
  config: LazyConfig;
  holder: SaveableStateHolder;
  tail: ElementRef;
}
/** The rows that are on the page. Rows without content take the room of the others, so the table stays a real one. */
const TableRows = <T>({ c, columns, config, holder, tail }: TableRowsProps<T>): void => {
  const slots = c.layout.compose(config);
  for (const { id, place, key: rowKey, element, extra, spacer, hasHole } of slots) {
    key(id, () => {
      if (hasHole) SpacerRow(spacer, columns.length);
      holder.ReusableStateProvider(rowKey, () => TableRow({ c, columns, row: c.rows[place], rowKey, place, element, extra }));
    });
  }
  if (c.layout.isLazy) SpacerRow(tail, columns.length);
  SideEffect(() => c.layout.committed());
};

const SpacerRow = (ref: ElementRef, columns: number): void => {
  Element("tr", { ref, attrs: { "data-k-spacer": "", "aria-hidden": "true" } }, () => Element("td", { attrs: { colspan: columns } }));
};

interface TableRowProps<T> {
  c: TableContext<T>;
  columns: readonly PlacedColumn<T>[];
  row: T;
  rowKey: LazyItemKey;
  place: number;
  element: ElementRef;
  extra: ElementRef;
}
const TableRow = <T>(r: TableRowProps<T>): void => {
  const { c, columns, row, rowKey, place } = r;
  const { state, p } = c;
  // Derived, so choosing one row does not run all the others again.
  const chosen = remember(rowKey, () => derivedStateOf(() => isSelected(state.selection, rowKey))).value;
  const isOpen = remember(rowKey, () => derivedStateOf(() => state.expandedRows.has(rowKey))).value;
  const detailsId = rememberId("details");
  const title = columns.find((x) => x.column)?.id;

  Element("tr", {
    ref: r.element,
    attrs: { role: "row", "data-k-row": place, "aria-rowindex": c.before + place + 2, "data-k-selected": chosen ? "" : null, "aria-selected": c.isGrid && p.selectable ? String(chosen) as "true" : null },
  }, () => {
    columns.forEach((placed, i) => key(placed.id, () => {
      const { column } = placed;
      const modifier = alignOf(placed).css({ "vertical-align": p.verticalAlign ?? "middle" }).then(pinOf(placed, i));
      const role = c.isGrid ? "gridcell" : "cell";
      if (!column) {
        return Element("td", { modifier, attrs: { role, "data-k-tool": "" } }, () => {
          if (placed.id === SELECT) RowCheckbox(c, rowKey, chosen, c.nameOf(row));
          else DetailsButton(c, rowKey, isOpen, c.nameOf(row), detailsId);
        });
      }
      const content = () => {
        const text = column.cell ? column.cell(row) : textOf(column.value?.(row));
        if (text !== undefined) Text(text);
      };
      if (placed.id === title) Element("th", { modifier, attrs: { role: "rowheader", scope: "row" } }, content);
      else Element("td", { modifier, attrs: { role, "data-label": column.header } }, content);
    }));
  });
  if (isOpen && p.rowDetails) {
    Element("tr", { ref: r.extra, attrs: { role: "row", id: detailsId } }, () => {
      Element("td", { modifier: Modifier.css({ "white-space": "normal" }), attrs: { role: c.isGrid ? "gridcell" : "cell", colspan: columns.length } }, () => p.rowDetails!(row));
    });
  }
};

const RowCheckbox = <T>(c: TableContext<T>, rowKey: LazyItemKey, checked: boolean, name: string): void => {
  // Only the click knows about Shift; the change comes right after it.
  const press = remember(() => ({ isRange: false }));
  Element("label", { modifier: choiceRow.css({ "justify-content": "center" }).size(44) }, () => {
    Element("input", {
      modifier: choiceInput, checked, attrs: { type: "checkbox", "aria-label": c.labels.selectRow(name) },
      on: {
        click: (e) => { press.isRange = e.shiftKey; },
        change: (e) => c.state.toggleRow(rowKey, e.currentTarget.checked, c.keys, press.isRange),
      },
    });
  });
};

const DetailsButton = <T>(c: TableContext<T>, rowKey: LazyItemKey, isOpen: boolean, name: string, detailsId: string): void => {
  Element("button", {
    modifier: Modifier.size(44).css({ display: "inline-grid", "place-items": "center", border: "0", background: "none", cursor: "pointer" }).color(Colors.muted),
    attrs: { type: "button", "aria-expanded": String(isOpen) as "true", "aria-controls": isOpen ? detailsId : null, "aria-label": c.labels.details(name) },
    on: { click: () => c.state.setExpanded(rowKey, !isOpen) },
  }, () => Icon("M6 9l6 6 6-6", { size: 20, modifier: Modifier.css({ rotate: isOpen ? "180deg" : "0deg" }).transition("rotate 150ms ease") }));
};
