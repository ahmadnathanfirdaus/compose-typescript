import type { ElementAnimationSpec } from "../../animation/element-spec.ts";
import { key } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { Modifier, px, type ModifierChain, type Size } from "../../style/modifier.ts";
import { reducePoints } from "../data/reduce-points.ts";
import { useChartCss } from "../frame/chart-css.ts";
import { moves, percent, type ChartMotion } from "../frame/chart-motion.ts";
import { bandScale, pointScale } from "../scale/band-scale.ts";
import { domainOf, linearScale } from "../scale/linear-scale.ts";
import { areaPath, linePath, type ChartCurve } from "../shape/curve-paths.ts";
import { symbolPath } from "../shape/symbol-path.ts";

export interface BasicSparklineProps extends WithModifier {
  /** Values at even distances. null is a gap. */
  data: readonly (number | null)[];
  /** What it says, in words, because there are no axes: "Visitors of the last week, from 120 to 310". */
  contentDescription: string;
  /** The default is "line". */
  kind?: "line" | "area" | "bar";
  /** How the line goes from one value to the next. The default is "linear". */
  curve?: ChartCurve;
  /** What the lower edge stands for. Give it and `max` to sparklines that are compared. */
  min?: number;
  /** What the upper edge stands for. */
  max?: number;
  /** A number is in px. The default is 32. The width is that of its place. */
  height?: Size;
  /** Puts a point on the last value, with this radius in px. */
  lastPointRadius?: number;
  /** Rounds the ends of bars, in px. */
  barRadius?: number;
  /** How the shape goes to new values. null for no movement. */
  animationSpec?: ElementAnimationSpec | null;
  lineModifier?: ModifierChain;
  areaModifier?: ModifierChain;
  /** For the bars, with `kind: "bar"`. */
  barModifier?: ModifierChain;
  /** For the point on the last value. */
  pointModifier?: ModifierChain;
}
const BOX = 1000;

/** A small chart without axes, next to a number or in a table. Modifier.color() gives it its color. */
export const BasicSparkline = (p: BasicSparklineProps): void => {
  useChartCss();
  const { data, kind = "line", curve = "linear" } = p;
  const motion = remember((): ChartMotion => ({ isReady: false }));
  motion.spec = p.animationSpec;
  const isValue = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n);
  const domain = domainOf(data.filter(isValue), { min: p.min, max: p.max, includeZero: kind === "bar" });
  const y = linearScale({ domain });
  const heightOf = (value: number) => 1 - Math.min(1, Math.max(0, y.positionOf(value)));
  // An area without a 0 on its axis goes down to the edge.
  const zero = heightOf(0);

  Element("span", { modifier: Modifier.attr("data-k-sparkline", "").style({ height: px(p.height ?? 32) }).then(p.modifier), attrs: { role: "img", "aria-label": p.contentDescription } }, () => {
    if (kind === "bar") {
      const x = bandScale({ domain: data.map((_, i) => i) });
      return Element("svg", { attrs: { "data-k-layer": "", "data-k-series": "", "aria-hidden": "true" } }, () => data.forEach((value, i) => key(i, () => {
        if (!isValue(value)) return;
        const [top, bottom] = [Math.min(heightOf(value), zero), Math.max(heightOf(value), zero)];
        Element("svg", { attrs: { x: percent(x.positionAt(i) - x.bandwidth / 2), width: percent(x.bandwidth), y: percent(top), height: percent(bottom - top) } }, () => {
          Element("rect", { modifier: p.barModifier, attrs: { "data-k-chart-bar": "", rx: p.barRadius, width: "100%", height: "200%", y: value < 0 ? "-100%" : null } });
        });
      })));
    }
    const x = pointScale({ domain: data });
    const all = data.map((_, i) => x.positionAt(i));
    const kept = reducePoints(all, data, 250);
    const numbers = kept.flatMap((i) => { const value = data[i]; return isValue(value) ? [Math.round(all[i] * BOX * 10) / 10, Math.round(heightOf(value) * BOX * 10) / 10] : [NaN, NaN]; });
    const path = (shape: "line" | "area") => (now: readonly number[]) => {
      const points = Array.from({ length: now.length / 2 }, (_, i) => (Number.isNaN(now[i * 2]) ? null : { x: now[i * 2], y: now[i * 2 + 1], y0: zero * BOX }));
      return shape === "line" ? linePath(points, curve) : areaPath(points, curve);
    };
    Element("svg", { attrs: { "data-k-layer": "", "data-k-series": "", "aria-hidden": "true", viewBox: `0 0 ${BOX} ${BOX}`, preserveAspectRatio: "none" } }, () => {
      for (const shape of kind === "area" ? (["area", "line"] as const) : (["line"] as const)) key(shape, () => {
        const [draw, look] = [path(shape), shape === "line" ? p.lineModifier : p.areaModifier];
        const d = draw(numbers);
        Element("path", {
          modifier: (look ?? Modifier).then(moves(d, { motion, to: numbers, write: (element, now) => element.setAttribute("d", draw(now)) })),
          attrs: { d, [shape === "line" ? "data-k-line" : "data-k-area"]: "", "vector-effect": "non-scaling-stroke" },
        });
      });
    });
    const last = data.findLastIndex(isValue);
    if (p.lastPointRadius && last >= 0) Element("svg", { attrs: { "data-k-layer": "", "data-k-series": "", "aria-hidden": "true" } }, () => {
      const at = { x: percent(all[last]), y: percent(heightOf(data[last]!)) };
      Element("svg", { modifier: Modifier.css({ overflow: "visible" }), attrs: at }, () => Element("path", { modifier: p.pointModifier, attrs: { "data-k-point": "", d: symbolPath("circle", p.lastPointRadius!) } }));
    });
  });
  DisposableEffect(motion, () => { motion.isReady = true; });
};
