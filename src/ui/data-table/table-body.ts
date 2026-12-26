import {
  DisposableEffect, key, SideEffect, remember, rememberElementRef, rememberExpansion, rememberId, derivedStateOf, rememberSaveableStateHolder, Modifier, Element, Icon,
  type ElementRef, type LazyItemKey, type SaveableStateHolder,
} from "../../framework.ts";
import { collectItems, lazyAttachment, rowPlacer, type LazyConfig } from "../../building-blocks/index.ts";
import { IconButton } from "../button/button.ts";
import { Checkbox } from "../form/choice.ts";
import { motionOf } from "../overlay/theme-speed.ts";
import { Motion } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import type { PlacedColumn } from "./column-layout.ts";
import { GroupRow } from "./group-row.ts";
import { isSelected } from "./selection.ts";
import { cellBase, tool } from "./table-head.ts";
import { SELECT, type TableContext } from "./table-context.ts";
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
  DisposableEffect(c.state.closedGroups, () => { if (entries) c.fading.play(body.current!, entries, p); });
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

  const { parts = {}, rowModifier } = p;
  const details = p.rowDetails && rememberExpansion(isOpen, { animationSpec: motionOf(p, "medium") });

  Element("tr", {
    ref: r.element, modifier: rowModifier ? (parts.row ?? Modifier).overrideWith(rowModifier(row, { isSelected: chosen })) : parts.row,
    attrs: { role: "row", "data-k-row": place, "aria-rowindex": c.entries ? null : c.before + place + 2, "data-k-selected": chosen ? "" : null, "aria-selected": c.isGrid && p.selectable ? String(chosen) as "true" : null },
  }, () => {
    columns.forEach((placed, i) => key(placed.id, () => {
      const { column } = placed;
      const own = column?.cellModifier;
      const modifier = cellBase(placed, i, c.padding).overrideWith(parts.cell).overrideWith(typeof own === "function" ? own(row) : own);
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
      if (placed.id === c.titleId) Element("th", { modifier, attrs: { role: "rowheader", scope: "row" } }, content);
      else Element("td", { modifier, attrs: { role, "data-label": column.header } }, content);
    }));
  });
  if (details?.isPresent) {
    Element("tr", { ref: r.extra, attrs: { role: "row", id: detailsId, "data-k-details": "" } }, () => {
      // Everything is in one element that can shrink to nothing, which the cell of a table cannot do with its padding.
      Element("td", { attrs: { role: c.isGrid ? "gridcell" : "cell", colspan: columns.length } }, () => {
        Element("div", { modifier: Modifier.css({ display: "flow-root" }).then(c.padding).then(details.modifier) }, () => p.rowDetails!(row));
      });
    });
  }
};

const RowCheckbox = <T>(c: TableContext<T>, rowKey: LazyItemKey, checked: boolean, name: string): void => {
  // Only the click knows about Shift; the change comes right after it.
  const press = remember(() => ({ isRange: false }));
  Checkbox({
    checked, label: c.labels.selectRow(name), hideLabel: true, modifier: tool.on("click", (e: MouseEvent) => { press.isRange = e.shiftKey; }),
    onCheckedChange: (on) => c.state.toggleRow(rowKey, on, c.keys, press.isRange),
  });
};

const DetailsButton = <T>(c: TableContext<T>, rowKey: LazyItemKey, isOpen: boolean, name: string, detailsId: string): void => {
  IconButton({
    contentDescription: c.labels.details(name), onClick: () => c.state.setExpanded(rowKey, !isOpen),
    modifier: Modifier.attrs({ "aria-expanded": String(isOpen), "aria-controls": isOpen ? detailsId : undefined }),
  }, () => Icon("M6 9l6 6 6-6", { size: 20, modifier: Modifier.css({ rotate: isOpen ? "180deg" : "0deg" }).transition(`rotate ${Motion.fast} ease-out`) }));
};
