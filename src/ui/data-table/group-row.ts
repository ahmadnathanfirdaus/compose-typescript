import { Element, Icon, key, Modifier, type ElementRef } from "../../framework.ts";
import { Colors, Motion } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import type { PlacedColumn } from "./column-layout.ts";
import type { RowGroup } from "./row-groups.ts";
import type { TableContext } from "./table-context.ts";
import { cellBase } from "./table-head.ts";

interface GroupRowProps<T> {
  c: TableContext<T>;
  columns: readonly PlacedColumn<T>[];
  group: RowGroup<T>;
  place: number;
  element: ElementRef;
}
/** The head of rows that belong together: their value, how many they are, and the `footer` of each column over them. */
export const GroupRow = <T>({ c, columns, group, place, element }: GroupRowProps<T>): void => {
  const { state, labels, p } = c;
  const isClosed = state.closedGroups.has(group.text);
  const role = c.isGrid ? "gridcell" : "cell";
  // As wide as it can be before the first sum.
  const names = columns.findIndex((x) => x.column) + 1;
  const sum = columns.findIndex((x, i) => i >= names && x.column?.footer);
  const width = sum < 0 ? columns.length : sum;

  Element("tr", { ref: element, modifier: p.parts?.group, attrs: { role: "row", "data-k-row": place, "data-k-group": "" } }, () => {
    Element("td", { attrs: { role, colspan: width } }, () => {
      Element("button", {
        attrs: { type: "button", "data-k-group-button": "", "aria-expanded": String(!isClosed) as "true" }, on: { click: () => state.setGroupClosed(group.text, !isClosed) },
      }, () => {
        Icon("M6 9l6 6 6-6", { size: 18, modifier: Modifier.attr("data-k-group-arrow", "").transition(`rotate ${Motion.fast} ease-out`) });
        Text(group.text || "\u2013");
        Text(labels.groupCount?.(group.rows.length) ?? `(${group.rows.length})`, { color: Colors.muted });
      });
    });
    columns.slice(width).forEach((placed, i) => key(placed.id, () => {
      const { column } = placed;
      Element("td", { modifier: cellBase(placed, width + i, c.padding).overrideWith(p.parts?.cell).overrideWith(column?.footerModifier), attrs: { role, "data-label": column?.header ?? null } }, () => {
        const text = column?.footer?.(group.rows);
        if (text !== undefined) Text(text);
      });
    }));
  });
};
