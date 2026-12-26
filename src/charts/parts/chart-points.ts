import { key } from "../../runtime/composer.ts";
import { Element } from "../../foundation/element.ts";
import { Modifier } from "../../style/modifier.ts";
import { isOnAxis, type CartesianModel, type PlacedPoint, type PlacedSeries } from "../data/cartesian-model.ts";
import { modifierFor, type ChartPartModifier } from "../data/chart-model.ts";
import { LocalChart, seriesModifier, stateOf } from "../frame/chart-context.ts";
import { moves, percent } from "../frame/chart-motion.ts";
import { symbolPath, type ChartSymbol } from "../shape/symbol-path.ts";
import { seriesFor } from "./chart-bars.ts";
import { ChartLayer } from "./chart-layer.ts";

export interface ChartPointsProps {
  /** Ids of the series to draw. By default all lines and areas. */
  series?: readonly string[];
  /** "active" shows those of the category under the pointer. A value alone between two gaps is always shown, because it has no line. */
  show?: "active" | "all";
  /** In px. The default is 4. */
  radius?: number;
  /** A shape for each series, by its number. The default is a circle. */
  symbols?: readonly ChartSymbol[];
  modifier?: ChartPartModifier;
}

export interface MarkProps {
  x: number;
  y: number;
  radius: number;
  symbol?: ChartSymbol;
  modifier?: ReturnType<typeof Modifier.then>;
}
const write = (element: Element, [x, y]: readonly number[]) => {
  element.setAttribute("x", percent(x));
  element.setAttribute("y", percent(y));
};
/** Internal: a shape with a size in px at a place in percent. */
export const PointMark = ({ x, y, radius, symbol = "circle", modifier }: MarkProps): void => {
  const { motion } = LocalChart.current;
  Element("svg", { modifier: Modifier.css({ overflow: "visible" }).then(moves(`${x} ${y}`, { motion, to: [x, y], write })), attrs: { x: percent(x), y: percent(y) } }, () => {
    Element("path", { modifier, attrs: { "data-k-point": "", d: symbolPath(symbol, radius) } });
  });
};

/** A shape at every value of a line, or only at those under the pointer. */
export const ChartPoints = (p: ChartPointsProps): void => {
  const series = seriesFor(["line", "area"], p.series);
  if (!series.length) return;
  ChartLayer({}, () => {
    for (const each of series) key(each.id, () => SeriesPoints(p, each));
  });
};

const SeriesPoints = (p: ChartPointsProps, series: PlacedSeries<unknown>): void => {
  const scope = LocalChart.current;
  const drawn = (scope.model as CartesianModel<unknown>).drawn(series);
  const isAlone = (i: number) => !drawn[i - 1] && !drawn[i + 1];
  Element("g", { modifier: seriesModifier(scope, scope.model.series[series.index]) }, () => {
    drawn.forEach((point, i) => { if (point && (p.show === "all" || isAlone(i))) key(point.index, () => Point(p, series, point)); });
    if (p.show !== "all") ActivePoint(p, series, (index) => !isAlone(drawn.findIndex((point) => point?.index === index)));
  });
};

const Point = ({ radius = 4, symbols, modifier }: ChartPointsProps, series: PlacedSeries<unknown>, point: PlacedPoint): void => {
  const scope = LocalChart.current;
  if (!isOnAxis(point.to) || !isOnAxis(point.at)) return;
  PointMark({ x: point.at, y: 1 - point.to, radius, symbol: symbols?.[series.index % symbols.length], modifier: modifierFor(modifier, stateOf(scope, scope.model.series[series.index], point.index)) });
};

const ActivePoint = (p: ChartPointsProps, series: PlacedSeries<unknown>, isMissing: (index: number) => boolean): void => {
  const { active } = LocalChart.current.state;
  const point = active?.index != null ? series.points[active.index] : null;
  // A new element for each place, so it does not travel there.
  if (point && isMissing(point.index)) key(point.index, () => Point(p, series, point));
};
