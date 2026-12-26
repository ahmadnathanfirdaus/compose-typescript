import { Element, Icon, mix, widgetCss } from "../../framework.ts";
import { Colors, Motion, Shapes, Sizes } from "../theme/theme.ts";
import { keyRule } from "./key-rule.ts";
import { HEAD_CELL, tableColor } from "./table-css.ts";

/** The button in a head: that of a BasicTable, and that of a DataTable. */
const SORT = ":is([data-k-sort],[data-k-dt-sort])";

/** What the button in a head does not have on its own: the way it is sorted, as a small key. */
export const useSortCss = widgetCss("table-sort-look", [
  // Heads that sort lie flat, because a row of raised ones would be louder than the rows. The arrows say that they can be pressed.
  `${HEAD_CELL}:has(>${SORT}){padding:0}` +
    // More exact than the rule of BasicTable that takes away the box of the button.
    `th>${SORT}{display:flex;align-items:center;gap:6px;width:100%;height:100%;min-height:${Sizes.control};padding:4px 12px;border:0;background:none;font:inherit;color:inherit;text-align:inherit;cursor:pointer;transition:background-color ${Motion.fast} ease-out}` +
    `th[data-k-align=center]>${SORT}{justify-content:center}` +
    // The arrow goes to the other side, so the name lines up with the numbers below it.
    `th[data-k-align=end]>${SORT}{flex-direction:row-reverse}`,
  `@media (hover:hover){${SORT}:hover{background:${mix(tableColor("content"), 8, tableColor("headerContainer"))};color:${tableColor("content")}}}` +
    `${SORT}:active{background:${mix(tableColor("content"), 14, tableColor("headerContainer"))}}${SORT}:focus-visible{outline-offset:-3px}` +
    `:is([aria-sort=ascending],[aria-sort=descending])>${SORT}{color:${tableColor("content")}}`,
  `[data-k-dt-arrow]{display:grid;place-items:center;flex-shrink:0;width:18px;height:18px;border-radius:${Shapes.extraSmall};color:${Colors.controlOutline}}` +
    `[aria-sort=descending]>${SORT}>[data-k-dt-arrow]>svg{rotate:180deg}` +
    `:is([aria-sort=ascending],[aria-sort=descending])>${SORT}>[data-k-dt-arrow]{${keyRule({ color: Colors.key, contentColor: Colors.primaryText, edge: Colors.keyEdge })}}`,
]);

const ARROW = "M12 20V5M5 12l7-7 7 7";
const BOTH_WAYS = "M8 9.5l4-4 4 4M8 14.5l4 4 4-4";
/** Always there, so people see that they can sort before they try, also on a touch screen. CSS turns it around. */
export const SortArrow = (isSorted: boolean): void => {
  Element("span", { attrs: { "data-k-dt-arrow": "", "aria-hidden": "true" } }, () => Icon(isSorted ? ARROW : BOTH_WAYS, { size: isSorted ? 12 : 16, strokeWidth: isSorted ? 3 : 2 }));
};
