import { widgetCss } from "../../style/css-registry.ts";

/** A bar that stays at the top of the page can say how high it is. */
const HEADER_TOP = "calc(var(--k-top-bar-height,0px) + env(safe-area-inset-top,0px))";
/** Only the table of this frame, not another one in a cell of it. */
const FRAME = "[data-k-dt-box]";
const TABLE = `${FRAME}>table`;
const ROW = `${TABLE}>:is(thead,tbody,tfoot)>tr`;
const CELL = `${ROW}>:is(td,th)`;
const HEAD_CELL = `${TABLE}>thead>tr>th`;

/**
 * Where things are and what stays in view, and nothing about how it looks. Written as rules, because container queries, pinned columns,
 * and the change to cards cannot be atomic classes. What is in :where() is only there until a design system says something else.
 */
export const useTableCss = widgetCss("data-table", [
  "[data-k-dt]{container:k-dt/inline-size}",
  "[data-k-dt-card-only]{display:none}",
  // Without its own height only the sideways direction scrolls. The other one has to say so, or it counts as scrolling too.
  `${FRAME}{overflow:auto hidden}${FRAME}[data-k-dt-box=tall]{overflow:auto;overscroll-behavior:contain;scroll-padding-top:52px}`,
  // All columns fit: without a box that scrolls in between, the header can stick to the screen.
  `${FRAME}[data-k-dt-box=wide][data-k-fits]{overflow:clip}`,
  `${TABLE}{table-layout:fixed}`,
  // Something has to be behind the cells that stay while others move below them.
  `:where(${ROW}){background:Canvas}${CELL}{background:inherit}:where(${CELL}){text-align:start;overflow-wrap:break-word}`,
  `${CELL}[data-k-align=center]{text-align:center}${CELL}[data-k-align=end]{text-align:end}`,
  `${HEAD_CELL}{position:sticky;top:0;z-index:2}`,
  // A box that scrolls has no bar above it. The head would come down over the first row.
  `${FRAME}[data-k-dt-box=wide][data-k-fits]>table>thead>tr>th{top:${HEADER_TOP}}`,
  `${TABLE}>tbody>tr>*{scroll-margin-block:calc(${HEADER_TOP} + 56px) 16px}`,
  `${CELL}[data-k-pin]{position:sticky;z-index:1}${HEAD_CELL}[data-k-pin]{z-index:3}`,
  // Rows that stand for others have to be exactly as high as they say, and details have to be able to shrink to nothing.
  `${ROW}[data-k-spacer]>td{padding:0;border:0}${ROW}[data-k-details]>td{padding:0}`,
  ":where([data-k-dt-sort],[data-k-group-button]){border:0;padding:0;background:none;color:inherit;font:inherit;text-align:inherit}:where([data-k-dt-sort]){width:100%}",
  // It stays in view while the columns scroll sideways.
  "[data-k-group-button]{position:sticky;inset-inline-start:0}",
  "[data-k-resize]{position:absolute;inset-block:0;inset-inline-end:0;width:16px;cursor:col-resize;touch-action:none}",
  // Fingers need more room than the line has.
  "@media (pointer:coarse){[data-k-resize]{width:28px}}",
  // A head that is dragged comes out of its row, and a thick line shows where it would go.
  `[data-k-column]{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}${HEAD_CELL}[data-k-moving]{z-index:5;cursor:grabbing}[data-k-moving]>*{pointer-events:none}` +
    // The line belongs to the head that moves, because that one lies above all others.
    `[data-k-moving=somewhere]::before{content:"";position:absolute;inset-block:0;left:calc(var(--k-drop-at) - 2px);width:4px}:where([data-k-moving=somewhere])::before{background:currentColor}`,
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
    `${table}>:is(tbody,tfoot)>tr{position:relative;display:flex;flex-wrap:wrap;align-items:center}`,
    `${cell},${cell}[data-k-pin]{display:grid;grid-template-columns:minmax(min(6rem,38%),38%) minmax(0,1fr);align-items:center;flex:1 0 100%;text-align:start;position:static}`,
    `${cell}[data-label]::before{content:attr(data-label)}`,
    // The name of the row is the title of the card, next to the checkbox and the button for details.
    `${cell}[scope=row]{display:block;flex:1 1 0;min-width:0}${cell}[scope=row]::before{content:none}`,
    `${cell}[data-k-tool]{display:block;flex:0 0 auto}${cell}[colspan]{display:block}`,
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
