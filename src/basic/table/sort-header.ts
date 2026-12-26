import type { Content } from "../../runtime/composer.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";

/** The same as the sort of rememberPagination(). */
export interface TableSort {
  column: string;
  descending: boolean;
}
export interface HeaderState {
  /** null while the rows are sorted by another column. */
  sorted: "ascending" | "descending" | null;
}

/** Another column starts anew, the same one turns around. */
export const nextSort = (sort: TableSort | null | undefined, column: string, descendingFirst = false): TableSort =>
  ({ column, descending: sort?.column === column ? !sort.descending : descendingFirst });

// Takes away the box that browsers draw for a button, in the lowest layer.
export const usePlainHeaderCss = widgetCss("table-sort", [
  "[data-k-sort]{border:0;padding:0;background:none;color:inherit;font:inherit;text-align:inherit;width:100%}",
]);

/** The button in the header of a column. It fills the cell, so the whole width can be pressed. */
export const SortHeader = ({ onClick, modifier }: { onClick: () => void } & WithModifier, content: Content): void => {
  Element("button", { modifier, attrs: { type: "button", "data-k-sort": "" }, on: { click: () => onClick() } }, content);
};
