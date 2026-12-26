import type { ModifierChain } from "../../style/modifier.ts";
import { clamp, type ChartScale } from "../scale/chart-scale.ts";
import { domainOf, linearScale } from "../scale/linear-scale.ts";
import { logDomainOf, logScale } from "../scale/log-scale.ts";
import { minutesOf, timeScale, type ChartTime } from "../scale/time-scale.ts";
import type { ChartPoint } from "../shape/curve-paths.ts";
import type { ChartSymbol } from "../shape/symbol-path.ts";
import { axisTexts, valueText, type ChartNumberFormat } from "../text/number-text.ts";
import { isChartTime, timeText, timeTexts } from "../text/time-text.ts";
import type { DateFormat } from "../../date/format-date.ts";
import type { AxesModel } from "./axes-model.ts";
import { isOnAxis, type ChartX, type ChartXAxis, type ChartYAxis, type PlacedAxis } from "./cartesian-model.ts";
import { seriesInfo, type ChartItem, type ChartSeriesInfo, type ChartStep, type ChartTableContent } from "./chart-model.ts";
import type { ChartTarget } from "./chart-state.ts";

export interface ScatterSeries<T> {
  name: string;
  id?: string;
  data: readonly T[];
  symbol?: ChartSymbol;
  /** For everything that belongs to this series, also in the legend: Modifier.color() gives it its color. */
  modifier?: ModifierChain;
}
export interface ScatterPoint {
  index: number;
  /** 0 to 1, from the start and from the top. */
  x: number;
  y: number;
  /** In px. */
  radius: number;
}
export interface ScatterInput<T> {
  series: readonly ScatterSeries<T>[];
  x: (row: T) => ChartX;
  y: (row: T) => number | null;
  size?: (row: T) => number | null;
  label?: (row: T) => string;
  xAxis?: ChartXAxis;
  yAxis?: ChartYAxis;
  hidden: readonly string[];
  alsoShow: readonly number[];
  valueTicks: number;
  radius: number;
  maxRadius: number;
  locale: string;
}

/** Bubbles reach further than their middle, and nobody knows yet how many px the axis has. Room below 0 would look like negative values. */
const roomFor = (values: readonly number[]): number[] => {
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const room = (high - low) * 0.06;
  return values.length ? [low >= 0 ? Math.max(0, low - room) : low - room, high <= 0 ? Math.min(0, high + room) : high + room] : [];
};

/** How near the pointer has to be, in px, from the edge of a point. */
const REACH = 32;

/** Points with two numbers, or a time and a number. */
export class ScatterModel<T> implements AxesModel<T> {
  readonly series: ChartSeriesInfo[];
  readonly x: PlacedAxis;
  readonly y: PlacedAxis;
  readonly end = null;
  readonly isHorizontal = false;
  readonly isEmpty: boolean;
  readonly placed: { info: ChartSeriesInfo; points: ScatterPoint[] }[];
  /** All points from the start to the end, for the arrow keys. */
  private readonly inOrder: { series: string; point: ScatterPoint }[];

  constructor(private readonly input: ScatterInput<T>) {
    const { series, xAxis = {}, yAxis = {}, hidden, locale, valueTicks } = input;
    this.series = seriesInfo(series.map(({ id, name, symbol = "circle" }) => ({ id, name, symbol })), "point");
    const shown = this.series.filter(({ id }) => !hidden.includes(id));
    const rows = shown.flatMap(({ index }) => [...series[index].data]);
    const [xs, ys] = [rows.map(input.x), rows.map(input.y)];
    const isTime = xs.length > 0 && xs.every(isChartTime);
    const numbers = xs.filter((value) => typeof value === "number");
    const withRoom = (given: number[]) => (input.size ? roomFor(given) : given);
    const xScale: ChartScale<any> = isTime ? this.times(xs as ChartTime[], xAxis)
      : xAxis.scale === "log" ? logScale({ domain: logDomainOf(numbers, { min: xAxis.min as number, max: xAxis.max as number }) })
      : linearScale({ domain: domainOf(withRoom(numbers), { min: xAxis.min as number, max: xAxis.max as number, niceFor: 8 }) });
    const values = [...ys, ...(rows.length ? input.alsoShow : [])].filter((value) => value !== null);
    const yScale = yAxis.scale === "log" ? logScale({ domain: logDomainOf(values, yAxis) }) : linearScale({ domain: domainOf(withRoom(values), { ...yAxis, niceFor: yAxis.tickCount ?? valueTicks }) });
    const xTicks = rows.length ? xScale.ticks(xAxis.tickCount ?? (isTime ? 14 : 10)) : [];
    const yTicks = rows.length ? yScale.ticks(yAxis.tickCount ?? valueTicks) : [];
    const xLabels = this.xTexts(xTicks.map(({ value }) => value), "axis");
    const yLabels = axisTexts(yTicks.map(({ value }) => value), locale, yAxis.format);
    this.x = { scale: xScale, options: xAxis, ticks: xTicks.map((tick, i) => ({ ...tick, label: xLabels[i] })) };
    this.y = { scale: yScale, options: yAxis, ticks: yTicks.map((tick, i) => ({ ...tick, label: yLabels[i], isZero: tick.value === 0 })) };

    const { size } = input;
    const largest = size ? Math.max(0, ...rows.map((row) => size(row) ?? 0)) : 0;
    // The area says how much, not the radius, or twice as much would look like four times.
    const radiusOf = (row: T) => (size ? Math.round(Math.max(2, input.maxRadius * Math.sqrt(Math.max(0, size(row) ?? 0) / (largest || 1))) * 10) / 10 : input.radius);
    this.placed = shown.map((info) => ({
      info,
      points: series[info.index].data.flatMap((row, index): ScatterPoint[] => {
        const value = input.y(row);
        const [x, y] = [xScale.positionOf(input.x(row)), value === null ? NaN : 1 - yScale.positionOf(value)];
        return isOnAxis(x) && isOnAxis(y) ? [{ index, x, y, radius: radiusOf(row) }] : [];
      }),
    }));
    this.inOrder = this.placed.flatMap(({ info, points }) => points.map((point) => ({ series: info.id, point }))).sort((a, b) => a.point.x - b.point.x || b.point.y - a.point.y);
    this.isEmpty = !this.inOrder.length;
  }

  private times(values: ChartTime[], axis: ChartXAxis): ChartScale<ChartTime> {
    const sorted = [...values].sort((a, b) => minutesOf(a) - minutesOf(b));
    return timeScale({ domain: [(axis.min as ChartTime) ?? sorted[0], (axis.max as ChartTime) ?? sorted.at(-1)!] });
  }
  private xTexts(values: ChartX[], place: "axis" | "value"): string[] {
    const { xAxis: { format } = {}, locale } = this.input;
    if (typeof format === "function") return values.map((value) => (format as (value: ChartX, place: string) => string)(value, place));
    if (values.every(isChartTime)) return place === "axis" ? timeTexts(values, locale, format as DateFormat) : values.map((value) => timeText(value, locale, format as DateFormat));
    const numbers = (format ?? { useGrouping: "min2" }) as ChartNumberFormat;
    return place === "axis" ? axisTexts(values as number[], locale, numbers) : values.map((value) => valueText(value as number, locale, numbers));
  }

  itemOf({ series, index }: ChartTarget): ChartItem<T> | null {
    const info = this.series.find(({ id }) => id === series);
    if (!info || index === null) return null;
    const row = this.input.series[info.index].data[index];
    if (row === undefined) return null;
    const { yAxis, locale, label } = this.input;
    const value = this.input.y(row);
    return { series: info, index, row, label: label?.(row) ?? this.xTexts([this.input.x(row)], "value")[0], value, valueText: value === null ? "" : valueText(value, locale, yAxis?.format) };
  }
  itemsNear(target: ChartTarget): ChartItem<T>[] { const item = this.itemOf(target); return item ? [item] : []; }
  placeOf({ series, index }: ChartTarget): ChartPoint | null {
    const placed = this.placed.filter(({ info }) => series === null || info.id === series);
    return placed.flatMap(({ points }) => points).find((point) => point.index === index) ?? null;
  }
  nearest(place: ChartPoint, { width, height }: { width: number; height: number }): ChartTarget | null {
    let [best, distance] = [null as ChartTarget | null, REACH];
    for (const { series, point } of this.inOrder) {
      const far = Math.hypot((point.x - place.x) * width, (point.y - place.y) * height) - point.radius;
      // Inside of several, the one whose middle is nearest compared with its size.
      if (far < distance) [best, distance] = [{ series, index: point.index }, far];
    }
    return best;
  }
  step(from: ChartTarget | null, step: ChartStep): ChartTarget | null {
    const target = (place: { series: string; point: ScatterPoint } | undefined) => (place ? { series: place.series, index: place.point.index } : null);
    const { inOrder } = this;
    if (step === "nextSeries" || step === "previousSeries") {
      const ids = this.placed.filter(({ points }) => points.length).map(({ info }) => info.id);
      const next = ids[(ids.indexOf(from?.series ?? "") + (step === "nextSeries" ? 1 : -1) + ids.length) % ids.length];
      const x = (from && this.placeOf(from)?.x) ?? 0;
      return target(inOrder.filter(({ series }) => series === next).toSorted((a, b) => Math.abs(a.point.x - x) - Math.abs(b.point.x - x))[0]);
    }
    // Along one series, as the lines of other charts.
    const own = from?.series ? inOrder.filter(({ series }) => series === from.series) : inOrder;
    const now = own.findIndex(({ point }) => point.index === from?.index);
    if (step === "first" || step === "last" || now < 0) return target(step === "last" || step === "previous" ? own.at(-1) : own[0]);
    const page = Math.max(2, Math.round(own.length / 10));
    return target(own[clamp(now + { next: 1, previous: -1, nextPage: page, previousPage: -page }[step], 0, own.length - 1)]);
  }

  table(mostRows: number): ChartTableContent {
    const { xAxis, yAxis } = this.input;
    const every = Math.max(1, Math.ceil(this.inOrder.length / mostRows));
    const items = this.inOrder.filter((_, i) => i % every === 0).map(({ series, point }) => this.itemOf({ series, index: point.index })!);
    const isNamed = this.series.length > 1;
    return {
      total: this.inOrder.length, header: [xAxis?.title ?? "", ...(isNamed ? [""] : []), yAxis?.title ?? (isNamed ? "" : this.series[0]?.name ?? "")],
      rows: items.map((item) => [item.label, ...(isNamed ? [item.series.name] : []), item.valueText]),
    };
  }
  get ends(): [string, string] | null {
    const labelOf = (row: { series: string; point: ScatterPoint }) => this.itemOf({ series: row.series, index: row.point.index })!.label;
    return this.inOrder.length ? [labelOf(this.inOrder[0]), labelOf(this.inOrder.at(-1)!)] : null;
  }
}
