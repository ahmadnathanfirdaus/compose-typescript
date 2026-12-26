import { widgetCss } from "../../style/css-registry.ts";
import { LONGEST_TURNED } from "../text/turned.ts";

/** Widths in em at which labels can change, each a tenth larger than the one before. */
const STEPS: number[] = [];
for (let width = 1; width < 4; width += 0.25) STEPS.push(width);
for (let width = 4; width < 260; width = Math.max(width + 1, Math.round(width * 1.1))) STEPS.push(width);
/** The next larger one, for `data-k-from` and `data-k-flat`. Wider than all of them is never. */
export const stepFor = (width: number): number | "never" => STEPS.find((step) => step >= width) ?? "never";

/** At an angle of 45 degrees, ending at their place. The first ones have little room before the edge of the chart, so they are cut off earlier. */
const turned = (step: number | string) => `[data-k-axis]>[data-k-flat="${step}"]{min-height:var(--k-reach)}[data-k-axis]>[data-k-flat="${step}"]>span{inset-inline-start:auto;inset-inline-end:calc(100% - var(--k-at) - .5em);justify-self:end;transform-origin:calc(50% - var(--k-side)*50%) 0;transform:rotate(calc(var(--k-side)*45deg));max-width:min(${LONGEST_TURNED}em,calc(var(--k-at)*1.41 + 3em))}`;
const LAYER = "[data-k-layer]";
/** The pattern takes the place of the color. */
const PATTERNED = "--k-fill:var(--k-pattern);--k-dasharray:var(--k-dash)";
/** Numbers on a pattern lie on a plate in its color, because stripes would run through them. */
const PLATE = "background:currentColor;border-radius:.3em;padding-inline:.15em;print-color-adjust:exact;-webkit-print-color-adjust:exact";
/** In pages from right to left, for the chart and for its shapes. */
const MIRRORED = ["--k-side:1", "transform:scaleX(-1)"];

/**
 * Nothing here needs a script: the grid gives the axes the room that their labels take, and container queries leave labels out where they
 * would touch. Their widths are in em, so they follow the size of the text.
 */
export const useChartCss = widgetCss("chart", [
  "[data-k-chart]{--k-side:-1;display:flex;flex-direction:column;margin:0;min-width:0;position:relative;container-type:inline-size}",
  "[data-k-frame]{display:grid;flex:1 1 auto;grid-template:minmax(var(--k-plot),1fr) auto auto/auto auto minmax(0,1fr) auto auto;padding-block-start:.6em;padding-inline-end:var(--k-end-room,0)}",
  "[data-k-plot]{grid-area:1/3;position:relative;min-width:0;container:k-axis/inline-size;touch-action:pan-y pinch-zoom;-webkit-tap-highlight-color:transparent}",
  "[data-k-plot][data-k-clickable]{cursor:pointer}",
  `${LAYER}{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}`,
  `${LAYER}[data-k-clip]{overflow:hidden}`,
  // The page decides the direction, not the composition, so shapes are turned around where they are drawn.
  ...["[data-k-chart]:dir(rtl){", `${LAYER}:dir(rtl){`].map((start, i) => start + MIRRORED[i] + "}"),
  `@supports not selector(:dir(rtl)){[dir=rtl] [data-k-chart]{${MIRRORED[0]}}[dir=rtl] ${LAYER}{${MIRRORED[1]}}}`,
  // The contrast themes of Windows change the color of text, and shapes take theirs from it. Without colors nobody could tell series apart.
  "[data-k-series]{forced-color-adjust:none}",
  // And they decide whether it is dark, not the page.
  "@media (forced-colors:active){[data-k-chart],[data-k-sparkline]{color-scheme:light dark}}",
  "[data-k-chart-bar],[data-k-sample]{fill:var(--k-fill,currentColor)}",
  "[data-k-line],[data-k-sample=line]{fill:none;stroke:currentColor;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:var(--k-dasharray,none)}",
  "[data-k-sample=line]{stroke-width:2.5}",
  "[data-k-patterns]{position:absolute;width:0;height:0}",
  `[data-k-patterned=always]{${PATTERNED}}`, `@media (forced-colors:active),(prefers-contrast:more),print{[data-k-patterned]{${PATTERNED}}[data-k-plate]{${PLATE}}}`,
  `[data-k-patterned=always][data-k-plate],[data-k-patterned=always] [data-k-plate]{${PLATE}}`, "@media print{[data-k-chart]{break-inside:avoid}}",
  "[data-k-area]{fill:currentColor;fill-opacity:.2}",
  "[data-k-point]{fill:currentColor}[data-k-slice]{fill:var(--k-fill,currentColor)}",
  "[data-k-rule]{stroke:currentColor;stroke-opacity:.2;shape-rendering:crispEdges}",
  "[data-k-rule=mark]{stroke-opacity:1}",
  "[data-k-band]{fill:currentColor;fill-opacity:.08}",

  "[data-k-axis]{white-space:nowrap}",
  "[data-k-axis=bottom]{grid-area:2/3;container:k-axis/inline-size}",
  "[data-k-axis=start]{grid-area:1/2}[data-k-axis=end]{grid-area:1/4}",
  // Without its own direction, -5 would be 5- in a page from right to left.
  "[data-k-labels]{display:grid}[data-k-labels]>span{grid-area:1/1;position:relative;unicode-bidi:plaintext}",
  "[data-k-axis=bottom]>div{grid-template-columns:minmax(0,1fr);padding-block-start:calc(.4em + var(--k-tick,0px)*.7)}",
  "[data-k-axis=bottom]>div>span{justify-self:start;align-self:start;inset-inline-start:var(--k-at);transform:translateX(calc(var(--k-side)*50%));overflow:hidden;text-overflow:ellipsis}",
  ":is([data-k-axis=start],[data-k-axis=end])>div{height:100%;grid-template-rows:minmax(0,1fr)}",
  ":is([data-k-axis=start],[data-k-axis=end])>div>span{align-self:start;max-width:36cqi;overflow:hidden;text-overflow:ellipsis;transform:translateY(-50%)}",
  "[data-k-axis=start]>div>span{justify-self:end;margin-inline-end:calc(.6em + var(--k-tick,0px)*.7)}[data-k-axis=end]>div>span{margin-inline-start:calc(.6em + var(--k-tick,0px)*.7)}",
  "[data-k-axis-title=bottom]{grid-area:3/3;text-align:center}",
  "[data-k-axis-title=start]{grid-area:1/1}[data-k-axis-title=end]{grid-area:1/5}",
  ":is([data-k-axis-title=start],[data-k-axis-title=end]){writing-mode:vertical-rl;transform:rotate(180deg);text-align:center}",
  '[data-k-from="never"]{display:none}', turned("never"),
  ...STEPS.map((step) => `@container k-axis (max-width:${step - 0.01}em){[data-k-from="${step}"]{display:none}${turned(step)}}`),

  "[data-k-legend]{display:flex;flex-wrap:wrap;gap:.25em 1em;margin:0;padding:0;list-style:none}",
  "[data-k-legend] button{display:inline-flex;align-items:center;gap:.4em}",
  "[data-k-swatch]{width:.75em;height:.75em;flex:none}[data-k-swatch=line]{width:1.5em}",
  // Colors of the system, like those of a page without styles. It lies on top of shapes, so it cannot do without a background.
  "[data-k-tooltip]{position:absolute;top:0;left:0;z-index:1;width:max-content;max-width:100%;box-sizing:border-box;pointer-events:none;background:Canvas;color:CanvasText}",
  "[data-k-tooltip-row]{display:flex;align-items:center;gap:.4em}",
  "[data-k-mark-label]{position:absolute;white-space:nowrap;pointer-events:none}",
  "[data-k-empty]{position:absolute;inset:0;display:grid;place-items:center}",
  "[data-k-placeholder]{fill:currentColor;stroke:none}[data-k-placeholder=line]{fill:none;stroke:currentColor}",
  // Each is a container of its own, so a number is left out where its bar has no room for it.
  "[data-k-bar-labels]{position:absolute;inset:0;pointer-events:none}",
  "[data-k-bar-label]{position:absolute;display:grid;grid-template-columns:minmax(0,1fr);container:k-axis k-bar/inline-size;white-space:nowrap;justify-items:center;pointer-events:none}",
  // Without its own direction, -5 would be 5- in a page from right to left.
  "[data-k-bar-label]>span,[data-k-round-label]>span,[data-k-center]>*{unicode-bidi:plaintext}",
  "[data-k-bar-label=inside]{container-type:size;align-items:center}[data-k-bar-label=end]{container-type:size;align-items:center;justify-items:start;padding-inline-start:.4em}[data-k-bar-label=start]{container-type:size;align-items:center;justify-items:end;padding-inline-end:.4em}",
  "@container k-bar (max-height:1.3em){[data-k-bar-label]:not([data-k-bar-label=above],[data-k-bar-label=below])>span{display:none}}",

  "[data-k-chart-table]{overflow-x:auto}",

  // Round charts keep their shape, as large as their place allows.
  "[data-k-round-plot]{container-type:size;display:grid;place-items:center}",
  "[data-k-round]{position:relative;width:min(100cqw - 2*var(--k-room-x,0px),(100cqh - 2*var(--k-room-y,0px))*var(--k-ratio));aspect-ratio:var(--k-ratio)}",
  `[data-k-round] ${LAYER}{transform:none}`,
  "[data-k-round-label]{position:absolute;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  "[data-k-round-label=name]{white-space:normal;overflow-wrap:normal;line-height:1.2;text-align:center}",
  "[data-k-center]{position:absolute;display:grid;place-items:center;text-align:center;pointer-events:none}",
  "[data-k-sparkline]{display:block;position:relative;min-width:0}",
]);
