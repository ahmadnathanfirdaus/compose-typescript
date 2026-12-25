import type { DataColumn } from "./types.ts";
import { key } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { Element } from "../element.ts";
import { toggleableStateOf, TriStateCheckbox } from "../form/tri-state-checkbox.ts";
import { Icon } from "../media/media.ts";
import { Text } from "../text/text.ts";
import type { PlacedColumn } from "./column-layout.ts";
import { ResizeHandle } from "./resize-handle.ts";
import { isSelected } from "./selection.ts";
import { SELECT, type TableContext } from "./table-context.ts";
import { canSort, nextSort } from "./table-query.ts";

export const alignOf = <T>({ column }: PlacedColumn<T>) => Modifier.css({ "text-align": column?.align ?? "start" });
export const pinOf = <T>({ pin }: PlacedColumn<T>, index: number) =>
  (pin ? Modifier.attr("data-k-pin", pin).css({ [`inset-inline-${pin}`]: `var(--k-dt-inset-${index}, 0px)` }) : Modifier);

export const TableHead = <T>(c: TableContext<T>, columns: readonly PlacedColumn<T>[]): void => {
  /** Otherwise the name of the handle would be part of the name of the column, which is read with every cell. */
  const hasHandle = (column: DataColumn<T>) => column.resizable !== false && Boolean(c.labels.resize);
  Element("thead", { attrs: { role: "rowgroup" } }, () => Element("tr", { attrs: { role: "row", "aria-rowindex": 1 } }, () => {
    columns.forEach((placed, i) => key(placed.id, () => {
      const { column } = placed;
      const sorted = column && c.sort.find((s) => s.column === column.id);
      Element("th", {
        modifier: alignOf(placed).then(pinOf(placed, i)),
        attrs: {
          role: "columnheader", scope: "col", "data-k-tool": column ? null : "", "aria-label": column && (column.headerContent || hasHandle(column)) ? column.header : null,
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
        if (hasHandle(column)) ResizeHandle({ column, state: c.state, label: c.labels.resize!(column.header) });
      });
    }));
  }));
};

const sortLook = Modifier.css({
  display: "inline-flex", "align-items": "center", gap: "6px", border: "0", background: "none", font: "inherit", cursor: "pointer", "text-align": "inherit", "max-width": "100%",
}).color("inherit").padding({ horizontal: 8 }).margin({ horizontal: -8 }).heightIn({ min: 44 }).borderRadius(Shapes.small).hover((m) => m.background(Colors.surfaceVariant));

const SortButton = <T>(c: TableContext<T>, { column }: PlacedColumn<T>, name: () => void): void => {
  const at = c.sort.findIndex((s) => s.column === column!.id);
  const isSorted = at >= 0;
  Element("button", {
    modifier: sortLook, attrs: { type: "button" },
    // Shift adds this column to the ones that are sorted already. A server that sorts by one column ignores it.
    on: { click: (e) => c.onSort(nextSort(c.sort, column!, e.shiftKey)) },
  }, () => {
    name();
    Icon("M12 19V6M6 12l6-6 6 6", {
      size: 16, modifier: Modifier.css({ "flex-shrink": "0", visibility: isSorted ? "visible" : "hidden", rotate: isSorted && c.sort[at].descending ? "180deg" : "0deg" }),
    });
    if (isSorted && c.sort.length > 1) Text(at + 1, { modifier: Modifier.css({ "font-size": "0.75rem" }).color(Colors.muted) });
  });
};

/** All rows on this page. */
export const PageCheckbox = <T>(c: TableContext<T>, hideLabel: boolean): void => {
  const { state, keys } = c;
  const { selection } = state;
  const status = toggleableStateOf(keys.map((k) => isSelected(selection, k)));
  TriStateCheckbox({
    state: status, label: c.labels.selectPage, hideLabel, enabled: keys.length > 0, modifier: Modifier.css({ "justify-content": "center", "min-width": "44px" }).heightIn({ min: 44 }),
    onClick: () => state.selectRows(keys, status !== "on", keys),
  });
};
