import { mix, widgetCss } from "../../framework.ts";
import { CELL, HEAD_CELL, ROW, TABLE, tableColor, textRule } from "../table/table-css.ts";
import { Colors, Elevation, Motion, Shapes, Sizes, Typography } from "../theme/theme.ts";

/** The frame of a DataTable, which is also that of a plain Table. */
const FRAME = "[data-k-dt-box]";
const only = (selector: string) => selector.replace("[data-k-table]", FRAME);
const [OWN_TABLE, OWN_ROW, OWN_CELL, OWN_HEAD] = [TABLE, ROW, CELL, HEAD_CELL].map(only);
const LINE = tableColor("border");
/** ComposeUiTheme({ density: "compact" }) for the frame only, without an element of its own: changing the density keeps the rows and the place in them. */
const COMPACT_RULE = "--ui-sizes-control:34px;--ui-sizes-small:28px;--ui-sizes-large:44px;--ui-sizes-edge:2px;--ui-sizes-edgeLarge:3px;--ui-sizes-row:max(34px,var(--ui-sizes-touch))";

/** Colors, lines, and distances. Where things are and what stays in view comes with BasicDataTable. */
export const useTableLookCss = widgetCss("data-table-look", [
  // Everything in the frame gets smaller, checkboxes and buttons included, and the tools above it stay as they are.
  `[data-k-dt=compact] ${FRAME}{${COMPACT_RULE};${textRule(Typography.bodySmall)}}`,
  `${OWN_TABLE}>:is(tbody,tfoot)>tr{background:${tableColor("container")}}${OWN_ROW}[data-k-selected]{background:${tableColor("selected")}}`,
  `@media (hover:hover){${OWN_ROW}[data-k-row]:not([data-k-selected]):hover{background:${tableColor("hover")}}}`,
  // A line where the columns that stay end.
  `${OWN_CELL}[data-k-pin=start]:where(:not(:has(+[data-k-pin=start]))){border-inline-end:1px solid ${LINE}}` +
    `${OWN_CELL}[data-k-pin=end]:where(:not([data-k-pin=end]+*)){border-inline-start:1px solid ${LINE}}`,
  // On the line of the text they would make the row a little higher, and by parts of a pixel.
  `${OWN_CELL}[data-k-tool]{padding:0;text-align:center}${OWN_CELL}[data-k-tool]>*{vertical-align:top}`,
  `${OWN_ROW}[data-k-details]>td{border:0;white-space:normal}${OWN_ROW}[data-k-details]>td>div{padding:var(--k-table-y) 12px}`,
  `${OWN_ROW}[data-k-group]{background:${mix(tableColor("content"), 5, tableColor("container"))};font-weight:600}${OWN_ROW}[data-k-group]>td{vertical-align:middle;font-weight:inherit}${OWN_ROW}[data-k-group]>:first-child{padding:0}` +
    `[data-k-group-button]{display:flex;align-items:center;gap:8px;min-height:${Sizes.control};max-width:100%;padding:4px 12px;border:0;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer}` +
    `[data-k-group-button]:focus-visible{outline-offset:-3px}[data-k-group-arrow]{flex-shrink:0}[aria-expanded=false]>[data-k-group-arrow]{rotate:-90deg}[aria-expanded=false]>[data-k-group-arrow]:dir(rtl){rotate:90deg}`,
  `${OWN_CELL}:focus-visible{outline-offset:-2px}`,
  // The chosen row is also marked at its beginning, for people who do not see the color.
  `${OWN_ROW}[data-k-selected]>:where(:first-child:not([data-k-pin])){position:relative}` +
    `${OWN_ROW}[data-k-selected]>:first-child::after{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:4px;background:${tableColor("indicator")}}` +
    `@media (forced-colors:active){${OWN_ROW}[data-k-selected]>:first-child::after{forced-color-adjust:none;background:Highlight}}`,
  `[data-k-resize]{border-radius:${Shapes.extraSmall}}` +
    `[data-k-resize]::after{content:"";position:absolute;inset-block:12px;inset-inline-end:0;width:1px;background:${LINE};transition:width ${Motion.fast},background ${Motion.fast}}` +
    `[data-k-resize]:is(:hover,:focus-visible,[data-k-active])::after{width:3px;background:${tableColor("indicator")}}[data-k-resize]:focus-visible{outline-offset:-3px}` +
    // At the end of the table, and next to the line of a column that stays, one line is enough.
    `:is(${OWN_HEAD}[data-k-pin],${OWN_HEAD}:last-child)>[data-k-resize]:not(:hover,:focus-visible,[data-k-active])::after{background:none}`,
  // The menu has a place of its own next to the name, before the handle for the width.
  // What it opens is no head, so it does not look like one.
  `[data-k-column-menu]{${textRule(Typography.body)};font-weight:400;color:${tableColor("content")};position:absolute;top:calc(50% - 14px);inset-inline-end:14px}${OWN_HEAD}:has(>[data-k-column-menu]){padding-inline-end:42px}` +
    `${OWN_HEAD}[data-k-align=end]:has(>[data-k-column-menu]){padding-inline:34px 0}${OWN_HEAD}[data-k-align=end]>[data-k-column-menu]{inset-inline:6px auto}` +
    `@media (pointer:coarse){[data-k-column-menu]{inset-inline-end:26px}${OWN_HEAD}:not([data-k-align=end]):has(>[data-k-column-menu]){padding-inline-end:54px}}`,
  // A head that is dragged comes out of its row.
  `${OWN_HEAD}[data-k-moving]{background:${Colors.surfaceRaised};color:${Colors.onSurface};border-radius:${Shapes.small};box-shadow:${Elevation.level3}}` +
    `${OWN_HEAD}[data-k-moving]>[data-k-dt-sort]{background:none;color:inherit}[data-k-moving=somewhere]::before{background:${tableColor("indicator")}}` +
    `@media (forced-colors:active){${OWN_HEAD}[data-k-moving]{outline:2px solid}[data-k-moving=somewhere]::before{forced-color-adjust:none;background:Highlight}}`,
]);

const cardRules = (width: number): string => {
  const table = `[data-k-dt-cards="${width}"]>*>${FRAME}>table`;
  const cell = `${table}>:is(tbody,tfoot)>tr>:is(td,th)`;
  return `@container k-dt (max-width:${width}px){` + [
    `${table}>:is(tbody,tfoot)>tr{padding:8px 4px}${table}>tbody>tr+tr,${table}>tfoot>tr{border-top:1px solid ${LINE}}`,
    `${cell},${cell}[data-k-pin]{gap:12px;padding:4px 12px;border:0}`,
    `${cell}[data-label]::before{${textRule(Typography.bodySmall)};color:${tableColor("label")}}${cell}[scope=row]{font-weight:600}`,
    `${cell}[data-k-tool]{flex-basis:${Sizes.control};padding:0}${cell}[data-k-tool]+[scope=row]{padding-inline-start:4px}`,
    `${table}>tbody>tr[data-k-spacer]{padding:0;border:0}${table}>tbody>tr[data-k-details]{border:0;padding:0}${table}>tbody>tr[data-k-details]>td{padding:0}${table}>tbody>tr[data-k-details]>td>div{padding:4px 16px 12px}`,
  ].join("") + "}";
};

const cards = new Map<number, () => void>();
/** For the same width as the rules of BasicDataTable that turn rows into cards. */
export const useCardLookCss = (width: number): void => {
  let use = cards.get(width);
  if (!use) cards.set(width, (use = widgetCss(`data-table-cards-look-${width}`, [cardRules(width)])));
  use();
};
