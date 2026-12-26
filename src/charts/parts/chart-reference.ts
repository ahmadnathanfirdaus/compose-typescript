import { Element, type WithModifier } from "../../foundation/element.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { ChartX } from "../data/cartesian-model.ts";
import { clamp } from "../scale/chart-scale.ts";
import { LocalChart } from "../frame/chart-context.ts";
import { moves, percent } from "../frame/chart-motion.ts";
import { ChartLayer, rememberAxes } from "./chart-layer.ts";

type Between<V> = readonly [from: V, to: V];
/** Something to compare the values with: a line at a value, or an area between two. */
export interface ChartReferenceProps extends WithModifier {
  /** A value, or from where to where. */
  y?: number | Between<number>;
  /** A category, a number, or a time, or from where to where. */
  x?: ChartX | Between<ChartX>;
  /** Which axis `y` is on. */
  axis?: "start" | "end";
  /** Shown at the end of a line, or in the corner of an area. */
  label?: string;
  labelModifier?: ModifierChain;
}

/** The values that have to be on the axis, so that the line can be seen. */
export const valuesOf = (references: readonly ChartReferenceProps[] = []): number[] => references.flatMap(({ y, axis }) => (y === undefined || axis === "end" ? [] : typeof y === "number" ? [y] : [...y]));

/** A line at a value or a category, or an area between two of them, such as a goal or a holiday. */
export const ChartReference = ({ x, y, axis, label, modifier, labelModifier }: ChartReferenceProps): void => {
  const axes = rememberAxes();
  const { motion } = LocalChart.current;
  const { scale } = y !== undefined ? (axis === "end" && axes.end ? axes.end : axes.y) : axes.x;
  const given = y ?? x;
  if (given === undefined) return;
  const isArea = typeof given === "object";
  const ends = (isArea ? [...given] : [given]).map((value) => scale.positionOf(value));
  if (ends.some(Number.isNaN)) return;
  // An area over categories covers the first and the last one whole.
  const half = isArea ? scale.bandwidth / 2 : 0;
  const [low, high] = [clamp(Math.min(...ends) - half, 0, 1), clamp(Math.max(...ends) + half, 0, 1)];
  if (!isArea && (ends[0] < 0 || ends[0] > 1)) return;
  const isLying = (y !== undefined) !== axes.isHorizontal;
  // Values go up, and categories go down.
  const [from, to] = isLying && y !== undefined ? [1 - high, 1 - low] : [low, high];
  const moved = (write: (element: SVGElement, now: readonly number[]) => void) => moves(`${from} ${to}`, { motion, to: [from, to], write });
  const setTo = (attributes: Record<string, number>) => (element: SVGElement) => { for (const [name, n] of Object.entries(attributes)) element.setAttribute(name, percent(n)); };
  ChartLayer({}, () => {
    if (isArea) {
      const place = isLying ? { x: "0%", width: "100%", y: percent(from), height: percent(to - from) } : { y: "0%", height: "100%", x: percent(from), width: percent(to - from) };
      const move = moved((element, [a, b]) => setTo(isLying ? { y: a, height: b - a } : { x: a, width: b - a })(element));
      return Element("rect", { modifier: Modifier.then(modifier).then(move), attrs: { "data-k-band": "", ...place } });
    }
    const at = percent(from);
    const move = moved((element, [a]) => setTo(isLying ? { y1: a, y2: a } : { x1: a, x2: a })(element));
    Element("line", { modifier: Modifier.then(modifier).then(move), attrs: { "data-k-rule": "mark", ...(isLying ? { x1: "0%", x2: "100%", y1: at, y2: at } : { x1: at, x2: at, y1: "0%", y2: "100%" }) } });
  });
  if (!label) return;
  // Above a line, or below it at the very top. Next to an upright one, on the side with more room.
  const [side, placeOf] = !isLying ? (from < 0.6 ? (["inset-inline-start", ([a]: readonly number[]) => a] as const) : (["inset-inline-end", ([, b]: readonly number[]) => 1 - b] as const))
    : isArea || from < 0.12 ? (["top", ([a]: readonly number[]) => a] as const) : (["bottom", ([a]: readonly number[]) => 1 - a] as const);
  const place = { ...(isLying ? { "inset-inline-end": "0" } : { top: "0" }), [side]: percent(placeOf([from, to])) };
  const move = moved(({ style }, now) => style.setProperty(side, percent(placeOf(now))));
  Element("span", { modifier: Modifier.style(place).then(labelModifier).then(move), attrs: { "data-k-mark-label": "", "aria-hidden": "true" }, text: label });
};
