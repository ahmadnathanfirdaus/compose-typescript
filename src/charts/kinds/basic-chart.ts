import type { Content } from "../../runtime/composer.ts";
import { rememberLocale } from "../../i18n/locale.ts";
import { CartesianModel, type ChartSeries, type ChartX, type ChartYAxis } from "../data/cartesian-model.ts";
import type { ChartItem, ChartPartModifier } from "../data/chart-model.ts";
import { ChartFrame, rememberStateOf } from "../frame/chart-frame.ts";
import { ChartBarLabels, type ChartBarLabelState } from "../parts/chart-bar-labels.ts";
import { ChartBars } from "../parts/chart-bars.ts";
import { ChartAreas, ChartLines } from "../parts/chart-lines.ts";
import { ChartPoints } from "../parts/chart-points.ts";
import { valuesOf } from "../parts/chart-reference.ts";
import type { ChartCurve } from "../shape/curve-paths.ts";
import type { ChartSymbol } from "../shape/symbol-path.ts";
import { drawAxes, endRoomOf, valueTicksFor, withAxesLayers, type AxesProps } from "./axes-look.ts";

export interface BarLook<T = unknown> {
  /** For single bars, by what they show and whether they are highlighted. */
  barModifier?: ChartPartModifier;
  /** Rounds the corners at the end of a bar, in px. */
  barRadius?: number;
  /** Bars do not get wider than this, in px. */
  maxBarSize?: number;
  /** Between bars of the same category, in px. */
  barGap?: number;
  /** Between bars on top of each other, in px. */
  stackGap?: number;
  /** Numbers on bars: true for the values, or a text of your own, or null for none. By default there are none. See ChartBarLabels. */
  barLabel?: boolean | ((item: ChartItem<T>) => string | null);
  barLabelModifier?: ChartPartModifier<ChartBarLabelState>;
}
export interface LineLook {
  /** For series that do not say it themselves. */
  curve?: ChartCurve;
  /** Which values get a point: those under the pointer, all of them, or none. */
  points?: "active" | "all" | "none";
  /** In px. */
  pointRadius?: number;
  /** A shape for each series, by its number, so that people do not have to tell colors apart. */
  symbols?: readonly ChartSymbol[];
  lineModifier?: ChartPartModifier;
  /** For single points, by what they show and whether they are highlighted. */
  pointModifier?: ChartPartModifier;
}
export interface AreaLook extends LineLook {
  areaModifier?: ChartPartModifier;
}

/** Rows of data, and what to show of them. */
export interface SeriesChartProps<T> extends AxesProps<T> {
  /** The rows. Each one is a place on the x axis. */
  data: readonly T[];
  /** The category of a row, or its number, day, or time. */
  x: (row: T) => ChartX;
  /** What is shown of every row: a name, and the value of it. */
  series: readonly ChartSeries<T>[];
  /** Puts all series on top of each other. "percent" makes every category add up to 100 %. */
  stacked?: boolean | "percent";
  /** The axis of series with `axis: "end"`. */
  endAxis?: ChartYAxis;
}
export interface BasicChartProps<T> extends SeriesChartProps<T>, BarLook<T>, AreaLook {
  /** "horizontal" is only for bars: they go from the start to the end, which leaves room for long names. */
  orientation?: "vertical" | "horizontal";
}

/** Numbers at the end of a bar need room between it and the end of the axis. On top of each other they lie on the bars. */
const roomForLabels = <T>({ data, series, stacked, orientation }: BasicChartProps<T>, hidden: readonly string[]): number[] => {
  if (stacked) return [];
  const values = series.filter((s) => (s.kind ?? "line") === "bar" && !s.stack && (s.axis ?? "start") === "start" && !hidden.includes(s.id ?? s.name)).flatMap((s) => data.map((row) => s.value(row) ?? 0));
  const more = orientation === "horizontal" ? 0.12 : 0.08;
  const reach = Math.max(0, ...values) - Math.min(0, ...values);
  return [Math.max(0, ...values) && Math.max(0, ...values) + reach * more, Math.min(0, ...values) && Math.min(0, ...values) - reach * more].filter(Boolean);
};

/** A horizontal chart grows with its bars, so their names never touch. */
const heightOf = (rows: number, groups: number): number => Math.max(120, rows * (16 + 16 * groups));

/**
 * Bars, lines, and areas of the same data in one chart, each as the `kind` of its series says. With content, it draws only that, on top of each other: the
 * parts ChartGrid, ChartBars, ChartLines, ChartAreas, ChartPoints, ChartCursor, ChartReference, and shapes of your own in a ChartLayer.
 *
 *   BasicChart({ contentDescription: "Sales", data, x: (row) => row.month, series: [{ name: "Sold", value: (row) => row.sold, kind: "bar" }] }, () => {
 *     ChartGrid();
 *     ChartBars({ radius: 4 });
 *   });
 */
export const BasicChart = <T>(p: BasicChartProps<T>, content?: Content): void => {
  const locale = rememberLocale();
  const state = rememberStateOf(p.state);
  const isHorizontal = p.orientation === "horizontal";
  const model = new CartesianModel<T>({
    data: p.data, x: p.x, series: p.series, xAxis: p.xAxis, yAxis: p.yAxis, endAxis: p.endAxis, stacked: p.stacked, hidden: state.hidden, isHorizontal, locale,
    alsoShow: [...valuesOf(p.references), ...(p.barLabel ? roomForLabels(p, state.hidden) : [])], valueTicks: valueTicksFor(p.height, isHorizontal),
  });
  const shapes = () => {
    ChartAreas({ curve: p.curve, modifier: p.areaModifier });
    ChartBars({ modifier: p.barModifier, radius: p.barRadius, maxSize: p.maxBarSize, gap: p.barGap, stackGap: p.stackGap });
    if (p.barLabel) ChartBarLabels({ text: p.barLabel === true ? undefined : p.barLabel, modifier: p.barLabelModifier, maxSize: p.maxBarSize });
    ChartLines({ curve: p.curve, modifier: p.lineModifier });
    if (p.points !== "none") ChartPoints({ show: p.points, radius: p.pointRadius, symbols: p.symbols, modifier: p.pointModifier });
  };
  ChartFrame(p, {
    model, state, isTurned: isHorizontal, endRoom: endRoomOf(model), height: isHorizontal ? heightOf(p.data.length, Math.max(1, ...model.visible.map(({ slots }) => slots))) : 240,
    ownModifier: ({ index }) => p.series[index].modifier, plot: content ?? withAxesLayers(p, shapes), around: drawAxes(p),
  });
};

export interface BasicBarChartProps<T> extends SeriesChartProps<T>, BarLook<T> {
  /** "horizontal" lets the bars go from the start to the end, which leaves room for long names. The default is "vertical". */
  orientation?: "vertical" | "horizontal";
}
const withKind = <T>(series: readonly ChartSeries<T>[], kind: "bar" | "line" | "area"): ChartSeries<T>[] => series.map((each) => ({ ...each, kind: each.kind ?? kind }));

/**
 * Compares amounts: bars next to each other, on top of each other with `stacked`, or from the start to the end with `orientation: "horizontal"`.
 *
 *   BasicBarChart({ contentDescription: "Sales", data, x: (row) => row.month, series: [{ name: "Sold", value: (row) => row.sold }] });
 */
export const BasicBarChart = <T>(p: BasicBarChartProps<T>): void => BasicChart<T>({ ...p, series: withKind(p.series, "bar") });

export interface BasicLineChartProps<T> extends SeriesChartProps<T>, LineLook {}
/** Shows how something changes. A missing value is a gap in the line, and thousands of points are fine. */
export const BasicLineChart = <T>(p: BasicLineChartProps<T>): void => BasicChart<T>({ ...p, series: withKind(p.series, "line") });

export interface BasicAreaChartProps<T> extends SeriesChartProps<T>, AreaLook {}
/** Lines with the area below them. With `stacked`, how a whole is made up over time. */
export const BasicAreaChart = <T>(p: BasicAreaChartProps<T>): void => BasicChart<T>({ ...p, series: withKind(p.series, "area") });
