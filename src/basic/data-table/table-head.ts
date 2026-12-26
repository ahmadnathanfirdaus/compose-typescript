import { Element } from "../../foundation/element.ts";
import { key } from "../../runtime/composer.ts";
import { rememberElementRef } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { BasicTriStateCheckbox } from "../choice/checkbox.ts";
import { columnDrag } from "../table/column-drag.ts";
import { BasicText } from "../text/basic-text.ts";
import type { BasicDataTableProps } from "./basic-data-table.ts";
import { actionsFor, moveColumn } from "./column-actions.ts";
import type { PlacedColumn } from "./column-layout.ts";
import type { DataTableCheckbox, DataTableHeader } from "./data-table-scope.ts";
import { ResizeHandle } from "./resize-handle.ts";
import { SELECT, type TableContext } from "./table-context.ts";
import { canSort, nextSort } from "./table-query.ts";
import type { DataColumn } from "./types.ts";

const pinOf = <T>({ pin }: PlacedColumn<T>, index: number): ModifierChain =>
  (pin ? Modifier.attr("data-k-pin", pin).css({ [`inset-inline-${pin}`]: `var(--k-dt-inset-${index}, 0px)` }) : Modifier);
/** Said with an attribute, because the rules for cards on phones have to take it back. */
const alignOf = ({ column }: PlacedColumn<any>): ModifierChain => (column?.align && column.align !== "start" ? Modifier.attr("data-k-align", column.align) : Modifier);
/** What every cell of a column has, in the head, the rows, and the footer. */
export const cellBase = <T>(placed: PlacedColumn<T>, index: number, content?: ModifierChain): ModifierChain =>
  alignOf(placed).then(pinOf(placed, index)).then(placed.column ? content : undefined);

/** Text as the design system draws it. */
export const drawText = <T>({ text = BasicText }: Pick<BasicDataTableProps<T>, "text">, value: string | number): void => text(value);

export const TableHead = <T>(c: TableContext<T>, columns: readonly PlacedColumn<T>[]): void => {
  const { p } = c;
  /** Otherwise the name of the handle would be part of the name of the column, which is read with every cell. */
  const hasHandle = (column: DataColumn<T>) => column.resizable !== false && Boolean(c.labels.resize);
  const hasMenu = p.columnMenu !== undefined;
  const drag = hasMenu ? Modifier.attach(columnDrag({
    canDrop: (id, target) => columns.find((x) => x.id === id)?.pin === columns.find((x) => x.id === target)?.pin,
    onMove: (id, target, side) => moveColumn(c, columns, id, target, side, document.body),
  })) : undefined;
  Element("thead", { attrs: { role: "rowgroup" } }, () => Element("tr", { modifier: (drag ?? Modifier).then(p.headerModifier), attrs: { role: "row", "aria-rowindex": 1 } }, () => {
    columns.forEach((placed, i) => key(placed.id, () => {
      const { column } = placed;
      const at = column ? c.sort.findIndex((s) => s.column === column.id) : -1;
      const sorted = at < 0 ? null : c.sort[at].descending ? "descending" : "ascending";
      Element("th", {
        // A button in it fills the cell, and has the distances itself.
        modifier: cellBase(placed, i, column && canSort(column) ? undefined : p.contentModifier).overrideWith(p.headerCellModifier).overrideWith(column?.headerModifier),
        attrs: {
          role: "columnheader", scope: "col", "data-k-tool": column ? null : "", "data-k-column": hasMenu && column && column.movable !== false ? column.id : null,
          "aria-label": column && (column.headerContent || hasMenu || hasHandle(column)) ? column.header : null,
          "aria-sort": !column || !canSort(column) ? null : sorted ?? "none",
        },
      }, () => {
        if (!column) {
          if (placed.id === SELECT) DrawCheckbox(p, c.pageCheckbox);
          return;
        }
        const header: DataTableHeader<T> = {
          column, canSort: canSort(column), sorted, position: sorted && c.sort.length > 1 ? at + 1 : null,
          name: () => (column.headerContent ? column.headerContent() : drawText(p, column.header)),
        };
        if (header.canSort) SortButton(c, header);
        else drawHeader(p, header);
        if (hasMenu) ColumnMenu(c, columns, column);
        if (hasHandle(column)) ResizeHandle({ column, state: c.state, hasMenu, label: c.labels.resize!(column.header) });
      });
    }));
  }));
};

const drawHeader = <T>({ headerContent }: BasicDataTableProps<T>, header: DataTableHeader<T>): void => (headerContent ? headerContent(header) : header.name());

const SortButton = <T>(c: TableContext<T>, header: DataTableHeader<T>): void => {
  const { p } = c;
  Element("button", {
    modifier: (p.contentModifier ?? Modifier).overrideWith(p.sortButtonModifier), attrs: { type: "button", "data-k-dt-sort": "" },
    // Shift adds this column to the ones that are sorted already. A server that sorts by one column ignores it.
    on: { click: (e) => c.setSort(nextSort(c.sort, header.column, e.shiftKey)) },
  }, () => drawHeader(p, header));
};

const ColumnMenu = <T>(c: TableContext<T>, columns: readonly PlacedColumn<T>[], column: DataColumn<T>): void => {
  const button = rememberElementRef();
  const actions = actionsFor(c, columns, column, button);
  if (!actions.length) return;
  Element("div", { attrs: { "data-k-column-menu": "" } }, () =>
    c.p.columnMenu!({ column, table: c, label: c.labels.columnMenu!(column.header), actions, buttonModifier: Modifier.ref(button) }));
};

export const DrawCheckbox = <T>({ checkbox }: BasicDataTableProps<T>, box: DataTableCheckbox): void => {
  if (checkbox) return checkbox(box);
  BasicTriStateCheckbox({ state: box.state, onClick: box.onToggle, enabled: box.enabled, contentDescription: box.label, modifier: box.modifier });
};
