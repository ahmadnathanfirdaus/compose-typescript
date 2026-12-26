import { rememberExpansion } from "../../animation/expandable-content.ts";
import { Element } from "../../foundation/element.ts";
import type { ElementRef } from "../../host/types.ts";
import { collectItems } from "../../lazy/lazy-items.ts";
import type { LazyConfig } from "../../lazy/lazy-layout.ts";
import { lazyAttachment } from "../../lazy/lazy-list.ts";
import { rowPlacer } from "../../lazy/lazy-placer.ts";
import type { LazyItemKey } from "../../lazy/types.ts";
import { key } from "../../runtime/composer.ts";
import { DisposableEffect, SideEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberId } from "../../runtime/remember.ts";
import { derivedStateOf } from "../../runtime/state.ts";
import { rememberSaveableStateHolder, type SaveableStateHolder } from "../../saveable/state-holder.ts";
import { Modifier } from "../../style/modifier.ts";
import { BasicButton } from "../choice/button.ts";
import type { PlacedColumn } from "./column-layout.ts";
import type { DataTableCheckbox, DataTableDetailsButton } from "./data-table-scope.ts";
import { GroupRow } from "./group-row.ts";
import { isSelected } from "./selection.ts";
import { SELECT, type TableContext } from "./table-context.ts";
import { cellBase, DrawCheckbox, drawText } from "./table-head.ts";
import { textOf } from "./table-query.ts";

const DEFAULT_LAZY_FROM = 100;

export const TableBody = <T>(c: TableContext<T>, columns: readonly PlacedColumn<T>[]): void => {
  const { layout, entries, p } = c;
  const rows: readonly unknown[] = entries ?? c.rows;
  const minimum = p.lazyFrom ?? DEFAULT_LAZY_FROM;
  const holder = rememberSaveableStateHolder();
  const [body, tail] = [rememberElementRef(), rememberElementRef()];
  const placer = remember(() => rowPlacer(tail));
  const items = remember(rows, c.keys, () => collectItems((scope) => scope.items(rows, { key: (_, i) => entries?.[i].key ?? c.keys[i] }, () => {})));
  const config: LazyConfig = {
    items, placer, axis: "vertical", isBoxed: false, initialCount: minimum, minimum, keepAll: false, isQuietWhenShort: true,
  };
  DisposableEffect(c.state.closedGroups, () => { if (entries) c.fading.play(body.current!, entries, p.animationSpec); });
  Element("tbody", {
    ref: body, modifier: Modifier.attach(lazyAttachment(layout)).css(rows.length > minimum ? { "overflow-anchor": "none" } : {}), attrs: { role: "rowgroup" },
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
      const entry = c.entries?.[place];
      holder.ReusableStateProvider(rowKey, () => {
        if (entry?.group) GroupRow({ c, columns, group: entry.group, place, element });
        else TableRow({ c, columns, row: entry ? entry.row : c.rows[place], rowKey, place, element, extra });
      });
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

  const { rowModifier, detailsAnimationSpec = p.animationSpec } = p;
  const details = p.rowDetails && rememberExpansion(isOpen, { animationSpec: detailsAnimationSpec });

  Element("tr", {
    ref: r.element, modifier: typeof rowModifier === "function" ? rowModifier(row, { isSelected: chosen }) : rowModifier,
    attrs: { role: "row", "data-k-row": place, "aria-rowindex": c.entries ? null : c.before + place + 2, "data-k-selected": chosen ? "" : null, "aria-selected": c.isGrid && p.selectable ? String(chosen) as "true" : null },
  }, () => {
    columns.forEach((placed, i) => key(placed.id, () => {
      const { column } = placed;
      const own = column?.cellModifier;
      const modifier = cellBase(placed, i, p.contentModifier).overrideWith(p.cellModifier).overrideWith(typeof own === "function" ? own(row) : own);
      const role = c.isGrid ? "gridcell" : "cell";
      if (!column) {
        return Element("td", { modifier, attrs: { role, "data-k-tool": "" } }, () => {
          if (placed.id === SELECT) RowCheckbox(c, rowKey, chosen, c.nameOf(row));
          else {
            DetailsButton(c, {
              label: c.labels.details(c.nameOf(row)), isOpen, onClick: () => state.setExpanded(rowKey, !isOpen),
              modifier: Modifier.attrs({ "aria-expanded": String(isOpen), "aria-controls": isOpen ? detailsId : undefined }),
            });
          }
        });
      }
      const content = () => {
        const text = column.cell ? column.cell(row) : textOf(column.value?.(row));
        if (text !== undefined) drawText(p, text);
      };
      if (placed.id === c.titleId) Element("th", { modifier, attrs: { role: "rowheader", scope: "row" } }, content);
      else Element("td", { modifier, attrs: { role, "data-label": column.header } }, content);
    }));
  });
  if (details?.isPresent) {
    Element("tr", { ref: r.extra, attrs: { role: "row", id: detailsId, "data-k-details": "" } }, () => {
      // Everything is in one element that can shrink to nothing, which the cell of a table cannot do with its padding.
      Element("td", { attrs: { role: c.isGrid ? "gridcell" : "cell", colspan: columns.length } }, () => {
        Element("div", { modifier: Modifier.css({ display: "flow-root" }).then(p.contentModifier).then(details.modifier) }, () => p.rowDetails!(row));
      });
    });
  }
};

const RowCheckbox = <T>(c: TableContext<T>, rowKey: LazyItemKey, checked: boolean, name: string): void => {
  // Only the click knows about Shift; the change comes right after it.
  const press = remember(() => ({ isRange: false }));
  const box: DataTableCheckbox = {
    state: checked ? "on" : "off", label: c.labels.selectRow(name), enabled: true, isRow: true,
    onToggle: () => c.state.toggleRow(rowKey, !checked, c.keys, press.isRange),
    modifier: Modifier.on("click", (e: MouseEvent) => { press.isRange = e.shiftKey; }),
  };
  DrawCheckbox(c.p, box);
};

const DetailsButton = <T>({ p }: TableContext<T>, button: DataTableDetailsButton): void => {
  if (p.detailsButton) return p.detailsButton(button);
  BasicButton({ onClick: button.onClick, modifier: button.modifier }, () => drawText(p, button.label));
};
