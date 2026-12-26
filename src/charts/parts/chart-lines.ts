import { key } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import { Element } from "../../foundation/element.ts";
import { Modifier } from "../../style/modifier.ts";
import { isOnAxis, type CartesianModel, type PlacedPoint, type PlacedSeries } from "../data/cartesian-model.ts";
import { modifierFor, type ChartPartModifier } from "../data/chart-model.ts";
import { LocalChart, seriesModifier, stateOf } from "../frame/chart-context.ts";
import { moves } from "../frame/chart-motion.ts";
import { areaPath, linePath, type ChartAreaPoint, type ChartCurve } from "../shape/curve-paths.ts";
import { seriesFor } from "./chart-bars.ts";
import { ChartLayer, rememberAxes } from "./chart-layer.ts";

/** Paths have coordinates in this box, stretched over the plot. The stroke is not stretched with them. */
const BOX = 1000;
const inBox = (part: number) => Math.round(part * BOX * 10) / 10;

/** Three numbers per point: where it is, and both edges. */
const numbersOf = (points: readonly (PlacedPoint | null)[]): number[] => points.flatMap((point) => (point ? [inBox(point.at), inBox(1 - point.from), inBox(1 - point.to)] : [NaN, NaN, NaN]));
const pointsOf = (numbers: readonly number[]): (ChartAreaPoint | null)[] => {
  const points = [];
  for (let i = 0; i < numbers.length; i += 3) points.push(Number.isNaN(numbers[i]) ? null : { x: numbers[i], y0: numbers[i + 1], y: numbers[i + 2] });
  return points;
};
/** A line with more or fewer points than before starts from where the old one was at the same places. */
export const matchLine = (before: readonly number[], to: readonly number[]): readonly number[] => {
  const old = pointsOf(before).filter((point) => point !== null);
  if (!old.length) return to;
  let at = 0;
  return pointsOf(to).flatMap((point) => {
    if (!point) return [NaN, NaN, NaN];
    while (at < old.length - 1 && old[at + 1].x < point.x) at++;
    const [a, b] = [old[at], old[Math.min(at + 1, old.length - 1)]];
    const part = b.x > a.x ? Math.min(1, Math.max(0, (point.x - a.x) / (b.x - a.x))) : 0;
    return [point.x, a.y0 + (b.y0 - a.y0) * part, a.y + (b.y - a.y) * part];
  });
};

interface ShapeProps {
  /** Ids of the series to draw. By default all of this kind. */
  series?: readonly string[];
  /** For series that do not say it themselves. The default is "linear". */
  curve?: ChartCurve;
  modifier?: ChartPartModifier;
}
export interface ChartLinesProps extends ShapeProps {}
export interface ChartAreasProps extends ShapeProps {}

const isOutside = ({ points }: PlacedSeries<unknown>) => points.some((point) => point && !(isOnAxis(point.to) && isOnAxis(point.at)));

const SeriesShape = (shape: "line" | "area", p: ShapeProps, series: PlacedSeries<unknown>): void => {
  const scope = LocalChart.current;
  const model = scope.model as CartesianModel<unknown>;
  const info = scope.model.series[series.index];
  const curve = series.source.curve ?? p.curve ?? "linear";
  const path = (numbers: readonly number[]) => (shape === "line" ? linePath : areaPath)(pointsOf(numbers), curve);
  const { to, d } = remember(series, curve, () => { const numbers = numbersOf(model.drawn(series)); return { to: numbers, d: path(numbers) }; });
  Element("path", {
    modifier: Modifier.attr(shape === "line" ? "data-k-line" : "data-k-area", "").then(modifierFor(p.modifier, stateOf(scope, info, null)))
      .then(moves(d, { motion: scope.motion, to, match: matchLine, write: (element, now) => element.setAttribute("d", path(now)) })),
    attrs: { d, "vector-effect": "non-scaling-stroke" },
  });
};

const Shapes = (shape: "line" | "area", kinds: string[], p: ShapeProps): void => {
  const series = seriesFor(kinds, p.series);
  if (!series.length) return;
  if (rememberAxes().isHorizontal) throw new Error("Only bars can go from the start to the end. Leave out orientation: \"horizontal\" for lines and areas.");
  ChartLayer({ viewBox: { width: BOX, height: BOX }, isClipped: series.some(isOutside) }, () => {
    for (const each of series) key(each.id, () => {
      const scope = LocalChart.current;
      Element("g", { modifier: seriesModifier(scope, scope.model.series[each.index]) }, () => SeriesShape(shape, p, each));
    });
  });
};

/** The lines of all series, and the upper edge of areas. A gap in the data is a gap in the line. */
export const ChartLines = (p: ChartLinesProps): void => Shapes("line", ["line", "area"], p);
/** The areas between a line and the axis, or the line below it when they are stacked. */
export const ChartAreas = (p: ChartAreasProps): void => Shapes("area", ["area"], p);
