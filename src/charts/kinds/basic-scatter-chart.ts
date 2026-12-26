import { key } from "../../runtime/composer.ts";
import { Element } from "../../foundation/element.ts";
import { rememberLocale } from "../../i18n/locale.ts";
import type { ChartX } from "../data/cartesian-model.ts";
import { modifierFor, type ChartPartModifier, type ChartSeriesInfo } from "../data/chart-model.ts";
import { ScatterModel, type ScatterPoint, type ScatterSeries } from "../data/scatter-model.ts";
import { LocalChart, seriesModifier, stateOf } from "../frame/chart-context.ts";
import { ChartFrame, rememberStateOf } from "../frame/chart-frame.ts";
import { ChartLayer } from "../parts/chart-layer.ts";
import { PointMark } from "../parts/chart-points.ts";
import { valuesOf } from "../parts/chart-reference.ts";
import type { ChartSymbol } from "../shape/symbol-path.ts";
import { drawAxes, endRoomOf, valueTicksFor, withAxesLayers, type AxesProps } from "./axes-look.ts";

export interface BasicScatterChartProps<T> extends AxesProps<T> {
  /** Every series has rows of its own. */
  series: readonly ScatterSeries<T>[];
  /** Where a point is from the start to the end. */
  x: (row: T) => ChartX;
  /** How high it is. Without a number, there is no point. */
  y: (row: T) => number | null;
  /** Makes bubbles of the points: their area shows this number. */
  size?: (row: T) => number | null;
  /** Name of a point, e.g. of a country. By default it is where the point is on the x axis. */
  label?: (row: T) => string;
  /** In px, without `size`. The default is 4. */
  pointRadius?: number;
  /** Of the largest bubble, in px. The default is 24. */
  maxPointRadius?: number;
  /** For single points, by what they show and whether they are highlighted. */
  pointModifier?: ChartPartModifier;
}

/** Shows whether two numbers belong together, and with `size` a third one. The pointer only has to be near a point. */
export const BasicScatterChart = <T>(p: BasicScatterChartProps<T>): void => {
  const locale = rememberLocale();
  const state = rememberStateOf(p.state);
  const model = new ScatterModel<T>({
    series: p.series, x: p.x, y: p.y, size: p.size, label: p.label, xAxis: p.xAxis, yAxis: p.yAxis, hidden: state.hidden, locale, alsoShow: valuesOf(p.references),
    valueTicks: valueTicksFor(p.height), radius: p.pointRadius ?? 4, maxRadius: p.maxPointRadius ?? 24,
  });
  const points = () => ChartLayer({}, () => {
    for (const { info, points: placed } of model.placed) key(info.id, () => SeriesPoints(info, placed, p.series[info.index].symbol, p.pointModifier));
  });
  ChartFrame(p, {
    model, state, height: 240, endRoom: endRoomOf(model), ownModifier: ({ index }) => p.series[index].modifier,
    plot: withAxesLayers({ ...p, grid: p.grid ?? "both", hasCursor: p.hasCursor ?? false }, points), around: drawAxes(p),
  });
};

const SeriesPoints = (info: ChartSeriesInfo, points: readonly ScatterPoint[], symbol: ChartSymbol | undefined, modifier: ChartPartModifier | undefined): void => {
  const scope = LocalChart.current;
  // Large bubbles lie behind small ones, or nobody could see those.
  const fromLarge = points.toSorted((a, b) => b.radius - a.radius);
  Element("g", { modifier: seriesModifier(scope, info) }, () => {
    for (const point of fromLarge) key(point.index, () => Point(info, point, symbol, modifier));
  });
};
const Point = (info: ChartSeriesInfo, { index, x, y, radius }: ScatterPoint, symbol: ChartSymbol | undefined, modifier: ChartPartModifier | undefined): void => {
  PointMark({ x, y, radius, symbol, modifier: modifierFor(modifier, stateOf(LocalChart.current, info, index)) });
};
