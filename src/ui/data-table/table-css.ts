import { mix, widgetCss } from "../../framework.ts";
import { CELL, HEAD_CELL, ROW, TABLE, tableColor, textRule } from "../table/table-css.ts";
import { Colors, Elevation, Motion, Shapes, Sizes, Typography } from "../theme/theme.ts";

const HEADER_TOP = "calc(var(--k-top-bar-height,0px) + env(safe-area-inset-top,0px))";
/** The frame of a DataTable, which is also that of a plain Table. */
const FRAME = "[data-k-dt-box]";
const only = (selector: string) => selector.replace("[data-k-table]", FRAME);
const [OWN_TABLE, OWN_ROW, OWN_CELL, OWN_HEAD] = [TABLE, ROW, CELL, HEAD_CELL].map(only);
const LINE = tableColor("border");
/** ComposeUiTheme({ density: "compact" }) for the frame only, without an element of its own: changing the density keeps the rows and the place in them. */
const COMPACT_RULE = "--ui-sizes-control:34px;--ui-sizes-small:28px;--ui-sizes-large:44px;--ui-sizes-edge:2px;--ui-sizes-edgeLarge:3px;--ui-sizes-row:max(34px,var(--ui-sizes-touch))";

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
  // A box that scrolls has no bar above it. The head would come down over the first row.
  `${FRAME}[data-k-dt-box=wide][data-k-fits]>table>thead>tr>th{top:${HEADER_TOP}}`,
  `${OWN_TABLE}>tbody>tr>*{scroll-margin-block:calc(${HEADER_TOP} + 56px) 16px}`,
  `${OWN_CELL}[data-k-pin]{position:sticky;z-index:1}${OWN_HEAD}[data-k-pin]{z-index:3}`,
  // A line where the columns that stay end.
  `${OWN_CELL}[data-k-pin=start]:where(:not(:has(+[data-k-pin=start]))){border-inline-end:1px solid ${LINE}}` +
    `${OWN_CELL}[data-k-pin=end]:where(:not([data-k-pin=end]+*)){border-inline-start:1px solid ${LINE}}`,
  // On the line of the text they would make the row a little higher, and by parts of a pixel.
  `${OWN_CELL}[data-k-tool]{padding:0;text-align:center}${OWN_CELL}[data-k-tool]>*{vertical-align:top}`,
  `${OWN_ROW}[data-k-spacer]>td{padding:0;border:0}${OWN_ROW}[data-k-details]>td{border:0;padding:0;white-space:normal}${OWN_ROW}[data-k-details]>td>div{padding:var(--k-table-y) 12px}`,
  `${OWN_ROW}[data-k-group]{background:${mix(tableColor("content"), 5, tableColor("container"))};font-weight:600}${OWN_ROW}[data-k-group]>td{vertical-align:middle;font-weight:inherit}${OWN_ROW}[data-k-group]>:first-child{padding:0}` +
    // It stays in view while the columns scroll sideways.
    `[data-k-group-button]{position:sticky;inset-inline-start:0;display:flex;align-items:center;gap:8px;min-height:${Sizes.control};max-width:100%;padding:4px 12px;border:0;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer}` +
    `[data-k-group-button]:focus-visible{outline-offset:-3px}[data-k-group-arrow]{flex-shrink:0}[aria-expanded=false]>[data-k-group-arrow]{rotate:-90deg}[aria-expanded=false]>[data-k-group-arrow]:dir(rtl){rotate:90deg}`,
  `${OWN_CELL}:focus-visible{outline-offset:-2px}`,
  // The chosen row is also marked at its beginning, for people who do not see the color.
  `${OWN_ROW}[data-k-selected]>:where(:first-child:not([data-k-pin])){position:relative}` +
    `${OWN_ROW}[data-k-selected]>:first-child::after{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:4px;background:${tableColor("indicator")}}` +
    `@media (forced-colors:active){${OWN_ROW}[data-k-selected]>:first-child::after{forced-color-adjust:none;background:Highlight}}`,
  `[data-k-resize]{position:absolute;inset-block:0;inset-inline-end:0;width:16px;cursor:col-resize;touch-action:none;border-radius:${Shapes.extraSmall}}` +
    `[data-k-resize]::after{content:"";position:absolute;inset-block:12px;inset-inline-end:0;width:1px;background:${LINE};transition:width ${Motion.fast},background ${Motion.fast}}` +
    `[data-k-resize]:is(:hover,:focus-visible,[data-k-active])::after{width:3px;background:${tableColor("indicator")}}[data-k-resize]:focus-visible{outline-offset:-3px}` +
    // At the end of the table, and next to the line of a column that stays, one line is enough.
    `:is(${OWN_HEAD}[data-k-pin],${OWN_HEAD}:last-child)>[data-k-resize]:not(:hover,:focus-visible,[data-k-active])::after{background:none}`,
  // Fingers need more room than the line has.
  "@media (pointer:coarse){[data-k-resize]{width:28px}}",
  // The menu has a place of its own next to the name, before the handle for the width.
  // What it opens is no head, so it does not look like one.
  `[data-k-column-menu]{${textRule(Typography.body)};font-weight:400;color:${tableColor("content")};position:absolute;top:calc(50% - 14px);inset-inline-end:14px}${OWN_HEAD}:has(>[data-k-column-menu]){padding-inline-end:42px}` +
    `${OWN_HEAD}[data-k-align=end]:has(>[data-k-column-menu]){padding-inline:34px 0}${OWN_HEAD}[data-k-align=end]>[data-k-column-menu]{inset-inline:6px auto}` +
    `@media (pointer:coarse){[data-k-column-menu]{inset-inline-end:26px}${OWN_HEAD}:not([data-k-align=end]):has(>[data-k-column-menu]){padding-inline-end:54px}}`,
  // A head that is dragged comes out of its row, and a thick line shows where it would go.
  `[data-k-column]{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}` +
    `${OWN_HEAD}[data-k-moving]{z-index:5;background:${Colors.surfaceRaised};color:${Colors.onSurface};border-radius:${Shapes.small};box-shadow:${Elevation.level3};cursor:grabbing}[data-k-moving]>*{pointer-events:none}` +
    `${OWN_HEAD}[data-k-moving]>[data-k-dt-sort]{background:none;color:inherit}` +
    // The line belongs to the head that moves, because that one lies above all others.
    `[data-k-moving=somewhere]::before{content:"";position:absolute;inset-block:0;left:calc(var(--k-drop-at) - 2px);width:4px;background:${tableColor("indicator")}}` +
    `@media (forced-colors:active){${OWN_HEAD}[data-k-moving]{outline:2px solid}[data-k-moving=somewhere]::before{forced-color-adjust:none;background:Highlight}}`,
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
    `${cell}[colspan]{display:block}${table}>tbody>tr[data-k-spacer]{padding:0;border:0}${table}>tbody>tr[data-k-details]{border:0;padding:0}${table}>tbody>tr[data-k-details]>td{padding:0}${table}>tbody>tr[data-k-details]>td>div{padding:4px 16px 12px}`,
    `${table}>tfoot>tr>:is(:empty,[data-k-tool]),${table}>tbody>tr[data-k-group]>:empty{display:none}`,
    // The name of the row is the title wherever its column is.
    `${table}>tbody>tr>[data-k-tool]{order:-2}${table}>tbody>tr>[scope=row]{order:-1}`,
  ].join("") + "}";
};

const cards = new Map<number, () => void>();
/** The width is part of a query, which cannot read a variable, so every width in use has its own rules. */
export const useCardCss = (width: number): void => {
  let use = cards.get(width);
  if (!use) cards.set(width, (use = widgetCss(`data-table-cards-${width}`, [cardRules(width)])));
  use();
};
