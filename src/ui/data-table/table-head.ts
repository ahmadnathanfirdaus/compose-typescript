import { columnDrag, toggleableStateOf, key, Modifier, Element, type ModifierChain } from "../../framework.ts";
import type { DataColumn } from "./types.ts";
import { Colors, Sizes } from "../theme/theme.ts";
import { SortArrow } from "../table/sort-head.ts";
import { alignment } from "../table/table-parts.ts";
import { TriStateCheckbox } from "../form/tri-state-checkbox.ts";
import { Text } from "../text/text.ts";
import type { PlacedColumn } from "./column-layout.ts";
import { ColumnMenu, moveColumn } from "./column-menu.ts";
import { ResizeHandle } from "./resize-handle.ts";
import { isSelected } from "./selection.ts";
import { SELECT, type TableContext } from "./table-context.ts";
import { canSort, nextSort } from "./table-query.ts";

const pinOf = <T>({ pin }: PlacedColumn<T>, index: number): ModifierChain =>
  (pin ? Modifier.attr("data-k-pin", pin).css({ [`inset-inline-${pin}`]: `var(--k-dt-inset-${index}, 0px)` }) : Modifier);
/** What every cell of a column has, in the head, the rows, and the footer. */
export const cellBase = <T>(placed: PlacedColumn<T>, index: number, padding?: ModifierChain): ModifierChain =>
  alignment(placed.column?.align).then(pinOf(placed, index)).then(placed.column ? padding : undefined);

export const TableHead = <T>(c: TableContext<T>, columns: readonly PlacedColumn<T>[]): void => {
  /** Otherwise the name of the handle would be part of the name of the column, which is read with every cell. */
  const hasHandle = (column: DataColumn<T>) => column.resizable !== false && Boolean(c.labels.resize);
  const { hasColumnMenu } = c.p;
  const drag = hasColumnMenu ? Modifier.attach(columnDrag({
    canDrop: (id, target) => columns.find((x) => x.id === id)?.pin === columns.find((x) => x.id === target)?.pin,
    onMove: (id, target, side) => moveColumn(c, columns, id, target, side, document.body),
  })) : undefined;
  Element("thead", { attrs: { role: "rowgroup" } }, () => Element("tr", { modifier: (drag ?? Modifier).then(c.p.parts?.head), attrs: { role: "row", "aria-rowindex": 1 } }, () => {
    columns.forEach((placed, i) => key(placed.id, () => {
      const { column } = placed;
      const sorted = column && c.sort.find((s) => s.column === column.id);
      Element("th", {
        // A button in it fills the cell, and has the distances itself.
        modifier: cellBase(placed, i, column && canSort(column) ? undefined : c.padding).overrideWith(c.p.parts?.headCell).overrideWith(column?.headerModifier),
        attrs: {
          role: "columnheader", scope: "col", "data-k-tool": column ? null : "", "data-k-column": hasColumnMenu && column && column.movable !== false ? column.id : null,
          "aria-label": column && (column.headerContent || hasColumnMenu || hasHandle(column)) ? column.header : null,
          "aria-sort": !column || !canSort(column) ? null : !sorted ? "none" : sorted.descending ? "descending" : "ascending",
        },
      }, () => {
        if (!column) {
          if (placed.id === SELECT) PageCheckbox(c, true);
          return;
        }
        const name = () => (column.headerContent ? column.headerContent() : Text(column.header));
        if (canSort(column)) SortButton(c, placed, name);
        else name();
        if (hasColumnMenu) ColumnMenu(c, columns, column);
        if (hasHandle(column)) ResizeHandle({ column, state: c.state, hasMenu: hasColumnMenu, label: c.labels.resize!(column.header) });
      });
    }));
  }));
};

const SortButton = <T>(c: TableContext<T>, { column }: PlacedColumn<T>, name: () => void): void => {
  const at = c.sort.findIndex((s) => s.column === column!.id);
  const isSorted = at >= 0;
  Element("button", {
    modifier: (c.padding ?? Modifier).overrideWith(c.p.parts?.sortButton), attrs: { type: "button", "data-k-dt-sort": "" },
    // Shift adds this column to the ones that are sorted already. A server that sorts by one column ignores it.
    on: { click: (e) => c.onSort(nextSort(c.sort, column!, e.shiftKey)) },
  }, () => {
    name();
    SortArrow(isSorted);
    if (isSorted && c.sort.length > 1) Text(at + 1, { color: Colors.muted });
  });
};
/** For a checkbox without words, as large as every other control. */
export const tool = Modifier.css({ "justify-content": "center" }).size(Sizes.control);

/** All rows on this page. */
export const PageCheckbox = <T>(c: TableContext<T>, hideLabel: boolean): void => {
  const { state, keys } = c;
  const { selection } = state;
  const status = toggleableStateOf(keys.map((k) => isSelected(selection, k)));
  TriStateCheckbox({
    state: status, label: c.labels.selectPage, hideLabel, enabled: keys.length > 0, modifier: hideLabel ? tool : undefined,
    onClick: () => state.selectRows(keys, status !== "on", keys),
  });
};
