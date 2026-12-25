import { widgetCss } from "../../style/css-registry.ts";
import { Colors, Motion, Shapes } from "../../style/theme.ts";

const CELL = ":is(td,th)";
const HEADER_TOP = "calc(var(--k-top-bar-height,0px) + env(safe-area-inset-top,0px))";

/** Written as rules, because container queries, pinned columns, and the change to cards cannot be atomic classes. */
export const useTableCss = widgetCss("data-table", [
  "[data-k-dt]{container:k-dt/inline-size;--k-dt-surface:var(--k-surface);--k-dt-pad:12px}[data-k-dt=compact]{--k-dt-pad:4px}",
  "[data-k-dt-card-only]{display:none}",
  // Without its own height only the sideways direction scrolls. The other one has to say so, or it counts as scrolling too.
  "[data-k-dt-box]{overflow:auto hidden;overscroll-behavior-x:contain;border-radius:inherit}[data-k-dt-box=tall]{overflow:auto;overscroll-behavior:contain;scroll-padding-top:52px}",
  // All columns fit: without a box that scrolls in between, the header can stick to the screen.
  "[data-k-dt-box=wide][data-k-fits]{overflow:clip}",
  "[data-k-dt] table{table-layout:fixed;border-collapse:separate;border-spacing:0}",
  `[data-k-dt] table ${CELL}{padding:var(--k-dt-pad) 12px;border-bottom:1px solid ${Colors.outline};background:inherit;overflow-wrap:break-word;font-weight:400}`,
  `[data-k-dt] tr{background:var(--k-dt-surface)}[data-k-dt] tr[data-k-selected]{background:${Colors.primaryContainer}}`,
  `@media (hover:hover){[data-k-dt] tbody tr[data-k-row]:not([data-k-selected]):hover{background:${Colors.surfaceContainer}}}`,
  "[data-k-dt] thead th{position:sticky;top:0;z-index:2;font-weight:600;padding-block:0;height:48px;vertical-align:middle}",
  `[data-k-dt-box=wide] thead th{top:${HEADER_TOP}}`,
  `[data-k-dt] tbody ${CELL}{scroll-margin-block:calc(${HEADER_TOP} + 56px) 16px}`,
  "[data-k-dt] th[scope=row]{font-weight:600}[data-k-dt] tfoot :is(td,th){font-weight:600;border-bottom:0}",
  `[data-k-dt] ${CELL}[data-k-pin]{position:sticky;z-index:1}[data-k-dt] thead th[data-k-pin]{z-index:3}`,
  `[data-k-dt] ${CELL}[data-k-pin=end]{box-shadow:-1px 0 ${Colors.outline}}[data-k-dt] ${CELL}[data-k-pin=start]{box-shadow:1px 0 ${Colors.outline}}`,
  "[data-k-dt] [data-k-tool]{padding:0!important;text-align:center}",
  "[data-k-dt] tr[data-k-spacer] td{padding:0;border:0}",
  `[data-k-dt] ${CELL}:focus-visible{outline-offset:-2px}`,
  `[data-k-resize]{position:absolute;inset-block:0;inset-inline-end:0;width:16px;cursor:col-resize;touch-action:none;border-radius:${Shapes.extraSmall}}` +
    `[data-k-resize]::after{content:"";position:absolute;inset-block:12px;inset-inline-end:0;width:1px;background:${Colors.outline};transition:width ${Motion.fast},background ${Motion.fast}}` +
    `[data-k-resize]:is(:hover,:focus-visible,[data-k-active])::after{width:3px;background:${Colors.primary}}`,
  // Fingers need more room than the line has.
  "@media (pointer:coarse){[data-k-resize]{width:28px}}",
]);

const cardRules = (width: number): string => {
  const at = `[data-k-dt-cards="${width}"]`;
  return `@container k-dt (max-width:${width}px){` + [
    `${at} [data-k-dt-card-only]{display:block}`,
    `${at} [data-k-dt-box=wide]{overflow:clip}`,
    `${at} table{display:block;width:100%!important;min-width:0!important}`,
    `${at} :is(colgroup,thead){display:none}${at} :is(tbody,tfoot,caption){display:block}`,
    `${at} tr{display:flex;flex-wrap:wrap;align-items:center;padding:12px 0;border-bottom:1px solid ${Colors.outline}}`,
    `${at} table ${CELL}{display:grid;grid-template-columns:minmax(6rem,38%) minmax(0,1fr);gap:12px;align-items:center;flex:1 0 100%;padding:4px;border:0;text-align:start!important;position:static;box-shadow:none}`,
    `${at} ${CELL}[data-label]::before{content:attr(data-label);color:${Colors.muted};font-weight:500;font-size:.875rem}`,
    // The name of the row is the title of the card, next to the checkbox and the button for details.
    `${at} table th[scope=row]{display:block;flex:1 1 0;min-width:0;font-size:1rem}${at} th[scope=row]::before{content:none!important}`,
    `${at} table [data-k-tool]{display:block;flex:0 0 44px}`,
    `${at} table :is(td,th)[colspan]{display:block}${at} tr[data-k-spacer]{padding:0;border:0}`,
  ].join("") + "}";
};

const cards = new Map<number, () => void>();
/** The width is part of a query, which cannot read a variable, so every width in use has its own rules. */
export const useCardCss = (width: number): void => {
  let use = cards.get(width);
  if (!use) cards.set(width, (use = widgetCss(`data-table-cards-${width}`, [cardRules(width)])));
  use();
};
