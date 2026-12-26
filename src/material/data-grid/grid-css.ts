import { mix, widgetCss } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { LINE } from "../table/table-cell.ts";
import { Colors, denseHeight, FontWeights, Shadows, Shape, TextStyles, Transitions } from "../theme/theme.ts";
import { contrastTextOn, lightDark, withWhite } from "../theme/tones.ts";
import type { DataGridDefaults } from "./types.ts";

const own = (name: string): string => `var(--m-grid-${name})`;
/** The colors as variables, so that thousands of rows need no classes of their own. What cannot be seen through stays that way, because pinned cells lie above others. */
export const gridColors = ({ container, content = container && contrastTextOn(container), border, header, selected }: NonNullable<DataGridDefaults["colors"]> = {}): Record<string, string> =>
  Object.fromEntries(Object.entries({ area: container, text: content, line: border, head: header, on: selected }).flatMap(([name, value]) => (value === undefined ? [] : [[`--m-grid-${name}`, value]])));

const tint = (color: string, light: number, dark: number): string => lightDark(mix(color, light, own("area")), mix(color, dark, own("area")));
const rule = (css: Record<string, string>): string => Object.entries(css).map((declaration) => declaration.join(":")).join(";");

const FRAME = "[data-m-grid] [data-k-dt-box]";
const TABLE = `${FRAME}>table`;
const ROW = `${TABLE}>:is(thead,tbody,tfoot)>tr`;
const CELL = `${ROW}>:is(td,th)`;
const HEAD = `${TABLE}>thead>tr>th`;
/** Cells below the head, of grids of one kind. */
const TEXT = (grid: string): string => `${grid} [data-k-dt-box]>table>:is(tbody,tfoot)>tr>:is(td,th)`;
const BODY_ROW = `${TABLE}>tbody>tr`;
const [PINNED_START, PINNED_END] = ["[data-k-pin=start]:where(:not(:has(+[data-k-pin=start])))", "[data-k-pin=end]:where(:not([data-k-pin=end]+*))"];
/** Of a compact grid. Everything in it is smaller then. */
const COMPACT = "[data-m-grid][data-k-dt=compact]";

/** Colors, lines, and distances. Where things are and what stays in view comes with BasicDataTable. All of it is in the lowest layer, so a modifier for a part wins. */
export const useGridCss = widgetCss("material-data-grid", [
  `[data-m-grid]{--m-grid-area:${lightDark(Colors.backgroundPaper, withWhite(Colors.backgroundPaper, 5))};--m-grid-text:${Colors.textPrimary};--m-grid-line:${LINE};--m-grid-head:${own("area")};--m-grid-on:${Colors.primaryText};--m-grid-row:${denseHeight(52, 3)};--m-grid-top:${denseHeight(56, 3)}}`,
  `${COMPACT}{--m-grid-row:36px;--m-grid-top:39px}`,
  // A table is as wide as its columns, and the lines should go on to the edge.
  `${TABLE}{width:100%!important;border-collapse:separate;border-spacing:0;color:${own("text")};${rule(textCss({ style: TextStyles.body2 }))}}`,
  `${TABLE}>:is(tbody,tfoot)>tr{background:${own("area")}}${CELL}{height:${own("row")};padding:0 10px;box-sizing:border-box;vertical-align:middle;font-weight:inherit}${BODY_ROW}+tr>*,${TABLE}>tfoot>tr>*{border-top:1px solid ${own("line")}}`,
  `${TEXT("[data-m-grid]:not([data-m-grid-wraps])")}:not([data-k-tool],[colspan]){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${TEXT("[data-m-grid-wraps]")}:not([data-k-tool]){padding-block:8px}`,
  `${HEAD}{height:${own("top")};background:${own("head")};border-bottom:1px solid ${own("line")};font-weight:${FontWeights.medium};white-space:nowrap}`,
  // The line between two heads is also where the width is changed.
  `${HEAD}::after{content:"";position:absolute;inset-block:calc(50% - 12px);inset-inline-end:0;width:2px;height:24px;background:${own("line")};pointer-events:none}${HEAD}[data-k-moving]::after{display:none}`,
  `[data-m-grid] [data-k-resize]::after{content:"";position:absolute;inset-block:calc(50% - 12px);inset-inline-end:0;width:2px;height:24px;z-index:1}@media (hover:hover){[data-m-grid] [data-k-resize]:hover::after{background:${own("text")}}}` +
    `[data-m-grid] [data-k-resize]:is(:focus-visible,[data-k-active])::after{background:${own("on")}}[data-m-grid] [data-k-resize]:focus-visible{outline-offset:-3px}`,
  `[data-m-grid] [data-k-dt-sort]{display:flex;align-items:center;gap:2px;width:100%;height:100%;min-height:28px;letter-spacing:inherit;cursor:pointer;overflow:hidden}[data-k-align=end]>[data-k-dt-sort]{flex-direction:row-reverse}[data-k-align=center]>[data-k-dt-sort]{justify-content:center}` +
    `[data-m-grid] [data-k-dt-sort]>:first-child{overflow:hidden;text-overflow:ellipsis}[data-m-grid] [data-k-dt-sort]:focus-visible{outline-offset:-2px;--m-sort-arrow:.5}@media (hover:hover){${HEAD}:hover>[data-k-dt-sort]{--m-sort-arrow:.5}}`,
  // The menu lies above the end of the name, and only shows where people are.
  `[data-m-grid] [data-k-column-menu]{position:absolute;top:calc(50% - 14px);inset-inline-end:6px;border-radius:14px;background:${own("head")};font-weight:${FontWeights.regular};text-align:start;white-space:normal;z-index:1}[data-m-grid] [data-k-align=end]>[data-k-column-menu]{inset-inline:6px auto}` +
    `@media (hover:hover){${HEAD}:not(:hover,:has(:focus-visible),:has([aria-expanded=true]))>[data-k-column-menu]{opacity:0}}@media (hover:none){${HEAD}:has(>[data-k-column-menu]){padding-inline-end:38px}${HEAD}[data-k-align=end]:has(>[data-k-column-menu]){padding-inline:38px 10px}}`,
  `@media (hover:hover){${BODY_ROW}[data-k-row]:hover{background:${tint(own("text"), 4, 8)}}}${ROW}[data-k-selected]{background:${tint(own("on"), 8, 16)}}@media (hover:hover){${BODY_ROW}[data-k-selected]:hover{background:${tint(own("on"), 12, 24)}}}`,
  `${CELL}[data-k-tool]{padding:0;text-align:center}${CELL}[data-k-tool]>*{vertical-align:middle}${COMPACT} [data-m-grid-tool]{margin-block:-4px}${CELL}:focus-visible{outline-offset:-2px}`,
  // A line where the columns that stay end.
  `${CELL}${PINNED_START}{border-inline-end:1px solid ${own("line")}}${CELL}${PINNED_END}{border-inline-start:1px solid ${own("line")}}${HEAD}${PINNED_START}:not([data-k-moving])::after{display:none}`,
  `${ROW}[data-k-spacer]>td{height:auto;padding:0;border:0}${ROW}[data-k-details]>td{height:auto;padding:0;white-space:normal}${ROW}[data-k-details]>td>div{padding:16px 10px}`,
  `${ROW}[data-k-group]>*{font-weight:${FontWeights.medium}}${ROW}[data-k-group]>:first-child{padding:0}[data-m-grid] [data-k-group-button]{display:flex;align-items:center;gap:4px;min-height:36px;max-width:100%;padding:0 10px;letter-spacing:inherit;cursor:pointer}` +
    `[data-m-grid] [data-k-group-button]:focus-visible{outline-offset:-2px}[aria-expanded=false]>[data-m-grid-arrow]{rotate:-90deg}[aria-expanded=false]>[data-m-grid-arrow]:dir(rtl){rotate:90deg}`,
  "[data-m-grid-flips]:dir(rtl){scale:-1 1}",
  // A head that is dragged comes out of its row.
  `${HEAD}[data-k-moving]{border-radius:${Shape.borderRadius};box-shadow:${Shadows[8]}}[data-m-grid] [data-k-moving=somewhere]::before{background:${own("on")}}@media (forced-colors:active){${HEAD}[data-k-moving]{outline:2px solid}[data-m-grid] [data-k-moving=somewhere]::before{forced-color-adjust:none;background:Highlight}}`,
  // The rows step back while new ones are on their way.
  `[data-m-grid] [aria-busy=true]>[data-k-dt-box]>table>tbody:has(>[data-k-row]){opacity:.7}[data-m-grid] tbody{transition:opacity ${Transitions.shorter} ${Transitions.easeInOut}}`,
]);

const cardRules = (width: number): string => {
  const table = `[data-k-dt-cards="${width}"][data-m-grid]>*>[data-k-dt-box]>table`;
  const cell = `${table}>:is(tbody,tfoot)>tr>:is(td,th)`;
  return `@container k-dt (max-width:${width}px){` + [
    `${table}>:is(tbody,tfoot)>tr{padding:8px 6px}${table}>tbody>tr+tr,${table}>tfoot>tr{border-top:1px solid ${own("line")}}`,
    `${cell},${cell}[data-k-pin]{gap:12px;height:auto;padding:4px 10px;border:0;white-space:normal!important;overflow:visible!important}`,
    `${cell}[data-label]::before{color:${Colors.textSecondary};${rule(textCss({ style: TextStyles.caption }))}}${cell}[scope=row]{font-weight:${FontWeights.medium}}`,
    `${cell}[data-k-tool]{flex-basis:42px;padding:0}${table}>tbody>tr[data-k-spacer]{padding:0;border:0}${table}>tbody>tr[data-k-details]{padding:0;border:0}${table}>tbody>tr[data-k-details]>td{padding:0}${table}>tbody>tr[data-k-details]>td>div{padding:4px 16px 12px}`,
  ].join("") + "}";
};
const cards = new Map<number, () => void>();
/** For the same width as the rules of BasicDataTable that turn rows into cards. */
export const useGridCardCss = (width: number): void => {
  let use = cards.get(width);
  if (!use) cards.set(width, (use = widgetCss(`material-data-grid-cards-${width}`, [cardRules(width)])));
  use();
};
