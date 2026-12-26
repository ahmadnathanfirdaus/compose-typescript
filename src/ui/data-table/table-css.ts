import { mix, widgetCss } from "../../framework.ts";
import { keyRule } from "../table/key-rule.ts";
import { CELL, HEAD_CELL, ROW, TABLE, tableColor, textRule } from "../table/table-css.ts";
import { Colors, Motion, Shapes, Sizes, Typography } from "../theme/theme.ts";

const HEADER_TOP = "calc(var(--k-top-bar-height,0px) + env(safe-area-inset-top,0px))";
/** The frame of a DataTable, which is also that of a plain Table. */
const FRAME = "[data-k-dt-box]";
const only = (selector: string) => selector.replace("[data-k-table]", FRAME);
const [OWN_TABLE, OWN_ROW, OWN_CELL, OWN_HEAD] = [TABLE, ROW, CELL, HEAD_CELL].map(only);
const LINE = tableColor("border");
/** ComposeUiTheme({ density: "compact" }) for the frame only, without an element of its own: changing the density keeps the rows and the place in them. */
const COMPACT_RULE = "--ui-sizes-control:34px;--ui-sizes-small:28px;--ui-sizes-large:44px;--ui-sizes-edge:2px;--ui-sizes-edgeLarge:3px;--ui-sizes-row:max(34px,var(--ui-sizes-touch))";
/** What the button in a head does not have on its own: the way it is sorted, as a small key. */
const SORT = "[data-k-dt-sort]";

/** Written as rules, because container queries, pinned columns, and the change to cards cannot be atomic classes. */
export const useTableCss = widgetCss("data-table", [
  "[data-k-dt]{container:k-dt/inline-size}",
  // Everything in the frame gets smaller, checkboxes and buttons included, and the tools above it stay as they are.
  `[data-k-dt=compact] ${FRAME}{${COMPACT_RULE};${textRule(Typography.bodySmall)}}`,
  "[data-k-dt-card-only]{display:none}",
  // Without its own height only the sideways direction scrolls. The other one has to say so, or it counts as scrolling too.
  `${FRAME}{overflow:auto hidden}${FRAME}[data-k-dt-box=tall]{overflow:auto;overscroll-behavior:contain;scroll-padding-top:52px}`,
  // All columns fit: without a box that scrolls in between, the header can stick to the screen.
  `${FRAME}[data-k-dt-box=wide][data-k-fits]{overflow:clip}`,
  `${OWN_TABLE}{table-layout:fixed}`,
  `${OWN_CELL}{background:inherit}`,
  // Something has to be behind the cells that stay while others move below them.
  `${OWN_TABLE}>:is(tbody,tfoot)>tr{background:${tableColor("container")}}${OWN_ROW}[data-k-selected]{background:${tableColor("selected")}}`,
  `@media (hover:hover){${OWN_ROW}[data-k-row]:not([data-k-selected]):hover{background:${tableColor("hover")}}}`,
  `${OWN_HEAD}{position:sticky;top:0;z-index:2}`,
  `${FRAME}[data-k-dt-box=wide]>table>thead>tr>th{top:${HEADER_TOP}}`,
  `${OWN_TABLE}>tbody>tr>*{scroll-margin-block:calc(${HEADER_TOP} + 56px) 16px}`,
  `${OWN_CELL}[data-k-pin]{position:sticky;z-index:1}${OWN_HEAD}[data-k-pin]{z-index:3}`,
  // A line where the columns that stay end.
  `${OWN_CELL}[data-k-pin=start]:where(:not(:has(+[data-k-pin=start]))){border-inline-end:1px solid ${LINE}}` +
    `${OWN_CELL}[data-k-pin=end]:where(:not([data-k-pin=end]+*)){border-inline-start:1px solid ${LINE}}`,
  // On the line of the text they would make the row a little higher, and by parts of a pixel.
  `${OWN_CELL}[data-k-tool]{padding:0;text-align:center}${OWN_CELL}[data-k-tool]>*{vertical-align:top}`,
  `${OWN_ROW}[data-k-spacer]>td{padding:0;border:0}${OWN_ROW}[data-k-details]>td{border:0;white-space:normal}`,
  `${OWN_CELL}:focus-visible{outline-offset:-2px}`,
  // The chosen row is also marked at its beginning, for people who do not see the color.
  `${OWN_ROW}[data-k-selected]>:where(:first-child:not([data-k-pin])){position:relative}` +
    `${OWN_ROW}[data-k-selected]>:first-child::after{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:4px;background:${tableColor("indicator")}}` +
    `@media (forced-colors:active){${OWN_ROW}[data-k-selected]>:first-child::after{forced-color-adjust:none;background:Highlight}}`,
  // Heads that sort lie flat, because a row of raised ones would be louder than the rows. The arrows say that they can be pressed.
  `${OWN_HEAD}:has(>${SORT}){padding:0}` +
    `${SORT}{display:flex;align-items:center;gap:6px;width:100%;height:100%;min-height:${Sizes.control};padding:4px 12px;border:0;background:none;font:inherit;color:inherit;text-align:inherit;cursor:pointer;transition:background-color ${Motion.fast} ease-out}` +
    `th[data-k-align=center]>${SORT}{justify-content:center}` +
    // The arrow goes to the other side, so the name lines up with the numbers below it.
    `th[data-k-align=end]>${SORT}{flex-direction:row-reverse}`,
  `@media (hover:hover){${SORT}:hover{background:${mix(tableColor("content"), 8, tableColor("headerContainer"))};color:${tableColor("content")}}}` +
    `${SORT}:active{background:${mix(tableColor("content"), 14, tableColor("headerContainer"))}}${SORT}:focus-visible{outline-offset:-3px}` +
    `:is([aria-sort=ascending],[aria-sort=descending])>${SORT}{color:${tableColor("content")}}`,
  `[data-k-dt-arrow]{display:grid;place-items:center;flex-shrink:0;width:18px;height:18px;border-radius:${Shapes.extraSmall};color:${Colors.controlOutline}}` +
    `[aria-sort=descending]>${SORT}>[data-k-dt-arrow]>svg{rotate:180deg}` +
    `:is([aria-sort=ascending],[aria-sort=descending])>${SORT}>[data-k-dt-arrow]{${keyRule({ color: Colors.key, contentColor: Colors.primaryText, edge: Colors.keyEdge })}}`,
  `[data-k-resize]{position:absolute;inset-block:0;inset-inline-end:0;width:16px;cursor:col-resize;touch-action:none;border-radius:${Shapes.extraSmall}}` +
    `[data-k-resize]::after{content:"";position:absolute;inset-block:12px;inset-inline-end:0;width:1px;background:${LINE};transition:width ${Motion.fast},background ${Motion.fast}}` +
    `[data-k-resize]:is(:hover,:focus-visible,[data-k-active])::after{width:3px;background:${tableColor("indicator")}}[data-k-resize]:focus-visible{outline-offset:-3px}` +
    // At the end of the table, and next to the line of a column that stays, one line is enough.
    `:is(${OWN_HEAD}[data-k-pin],${OWN_HEAD}:last-child)>[data-k-resize]:not(:hover,:focus-visible,[data-k-active])::after{background:none}`,
  // Fingers need more room than the line has.
  "@media (pointer:coarse){[data-k-resize]{width:28px}}",
]);

const cardRules = (width: number): string => {
  const at = `[data-k-dt-cards="${width}"]`;
  const table = `${at}>*>${FRAME}>table`;
  const cell = `${table}>:is(tbody,tfoot)>tr>:is(td,th)`;
  return `@container k-dt (max-width:${width}px){` + [
    `${at} [data-k-dt-card-only]{display:block}`,
    `${at}>*>${FRAME}[data-k-dt-box=wide]{overflow:clip}`,
    `${table}{display:block;width:100%!important;min-width:0!important}`,
    `${table}>:is(colgroup,thead){display:none}${table}>:is(tbody,tfoot,caption){display:block}`,
    `${table}>:is(tbody,tfoot)>tr{position:relative;display:flex;flex-wrap:wrap;align-items:center;padding:8px 4px}${table}>tbody>tr+tr,${table}>tfoot>tr{border-top:1px solid ${LINE}}`,
    `${cell},${cell}[data-k-pin]{display:grid;grid-template-columns:minmax(min(6rem,38%),38%) minmax(0,1fr);gap:12px;align-items:center;flex:1 0 100%;padding:4px 12px;border:0;text-align:start;position:static}`,
    `${cell}[data-label]::before{content:attr(data-label);${textRule(Typography.bodySmall)};color:${tableColor("label")}}`,
    // The name of the row is the title of the card, next to the checkbox and the button for details.
    `${cell}[scope=row]{display:block;flex:1 1 0;min-width:0;font-weight:600}${cell}[scope=row]::before{content:none}`,
    `${cell}[data-k-tool]{display:block;flex:0 0 ${Sizes.control};padding:0}${cell}[data-k-tool]+[scope=row]{padding-inline-start:4px}`,
    `${cell}[colspan]{display:block}${table}>tbody>tr[data-k-spacer]{padding:0;border:0}${table}>tbody>tr[data-k-details]{border:0;padding-top:0}`,
    `${table}>tfoot>tr>:is(:empty,[data-k-tool]){display:none}`,
  ].join("") + "}";
};

const cards = new Map<number, () => void>();
/** The width is part of a query, which cannot read a variable, so every width in use has its own rules. */
export const useCardCss = (width: number): void => {
  let use = cards.get(width);
  if (!use) cards.set(width, (use = widgetCss(`data-table-cards-${width}`, [cardRules(width)])));
  use();
};
