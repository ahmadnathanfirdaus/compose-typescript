import type { DateFormat } from "../../date/format-date.ts";
import type { ModifierChain } from "../../style/modifier.ts";
import { bandScale, pointScale, type CategoryScale } from "../scale/band-scale.ts";
import { clamp, type ChartScale, type ChartTick } from "../scale/chart-scale.ts";
import { domainOf, linearScale } from "../scale/linear-scale.ts";
import { logDomainOf, logScale } from "../scale/log-scale.ts";
import { minutesOf, timeScale, type ChartTime } from "../scale/time-scale.ts";
import type { ChartCurve, ChartPoint } from "../shape/curve-paths.ts";
import { axisTexts, valueText, type ChartNumberFormat } from "../text/number-text.ts";
import { isChartTime, timeText, timeTexts } from "../text/time-text.ts";
import { seriesInfo, type ChartItem, type ChartModel, type ChartSeriesInfo, type ChartStep, type ChartTableContent } from "./chart-model.ts";
import type { ChartTarget } from "./chart-state.ts";
import { reducePoints } from "./reduce-points.ts";
import { stackValues, type StackedValue } from "./stack-values.ts";

/** A category, a number, a day such as "2026-12-26", or a time such as "2026-12-26T19:30". */
export type ChartX = string | number;

export interface ChartAxisLook {
  /** Shown next to the axis. */
  title?: string;
  /** About how many labels. Fewer are shown when there is less room. */
  tickCount?: number;
  /** false leaves out the labels, and the room for them. */
  isVisible?: boolean;
}
export interface ChartXAxis extends ChartAxisLook {
  /**
   * "band" and "point" put one category after the other. "linear", "log", and "time" put values at their real distance. By default bars have bands, numbers
   * and dates have their distance, and anything else is a category.
   */
  scale?: "band" | "point" | "linear" | "log" | "time";
  min?: ChartX;
  max?: ChartX;
  /** Dates and numbers are written in the language of the page. This says how, or is a text of your own. */
  format?: DateFormat | ChartNumberFormat | ((value: never, place: "axis" | "value") => string);
  /**
   * When there is not enough room: "fewer" leaves labels out, "turned" writes them at an angle, and "shortened" ends them with an ellipsis. "auto" turns the
   * names of bars, and leaves out the others.
   */
  whenNarrow?: "auto" | "fewer" | "turned" | "shortened";
  /** Room between the bars of two categories, as a part of the distance between them. The default is 0.2. */
  bandPadding?: number;
}
export interface ChartYAxis extends ChartAxisLook {
  scale?: "linear" | "log";
  min?: number;
  max?: number;
  /** Bars and areas always begin at 0. This does it for lines too. */
  includeZero?: boolean;
  format?: ChartNumberFormat;
}

export interface ChartSeries<T> {
  /** Shown in the legend and the tooltip, and read aloud. */
  name: string;
  /** For state and keys. The name by default. */
  id?: string;
  /** null leaves a gap. */
  value: (row: T) => number | null | undefined;
  /** How it is drawn, where kinds can be mixed. */
  kind?: "bar" | "line" | "area";
  /** Series with the same word are put on top of each other. */
  stack?: string;
  /** "end" measures it on a second axis on the other side. More than two are too many to read. */
  axis?: "start" | "end";
  curve?: ChartCurve;
  /** For everything that belongs to this series, also in the legend: Modifier.color() gives it its color. */
  modifier?: ModifierChain;
}

export interface PlacedPoint {
  index: number;
  value: number;
  /** Along the axis of the categories, 0 to 1. */
  at: number;
  /** Along the axis of the values: where it begins, and where it ends. */
  from: number;
  to: number;
  share?: number;
  /** The end of a stack, which is where corners are round. */
  isOuter: boolean;
}
export interface PlacedSeries<T> extends ChartSeriesInfo {
  source: ChartSeries<T>;
  kind: "bar" | "line" | "area";
  points: (PlacedPoint | null)[];
  /** Which bar of its category it is, and out of how many next to each other. */
  slot: number;
  slots: number;
}

export interface ChartTickLabel extends ChartTick {
  label: string;
  isZero?: boolean;
}
export interface PlacedAxis {
  scale: ChartScale<any>;
  ticks: ChartTickLabel[];
  options: ChartXAxis | ChartYAxis;
}

export interface CartesianInput<T> {
  data: readonly T[];
  x: (row: T) => ChartX;
  series: readonly ChartSeries<T>[];
  xAxis?: ChartXAxis;
  yAxis?: ChartYAxis;
  endAxis?: ChartYAxis;
  isHorizontal?: boolean;
  stacked?: boolean | "percent";
  hidden: readonly string[];
  /** Values that have to be on the axis as well, for lines that mark something. */
  alsoShow?: readonly number[];
  valueTicks: number;
  locale: string;
}

/** With a little more room than nothing, because fractions are not exact. */
export const isOnAxis = (position: number): boolean => position >= -0.0001 && position <= 1.0001;
const isNumber = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const LOTS = 1000;

/** The words of a place on the axis of categories. */
const xTexts = (axis: ChartXAxis, values: readonly ChartX[], locale: string, place: "axis" | "value"): string[] => {
  const { format } = axis;
  if (typeof format === "function") return values.map((value) => (format as (value: ChartX, place: string) => string)(value, place));
  if (values.length && values.every(isChartTime)) return place === "axis" ? timeTexts(values, locale, format as DateFormat) : values.map((value) => timeText(value, locale, format as DateFormat));
  if (axis.scale === undefined || axis.scale === "linear" || axis.scale === "log") {
    if (values.length && values.every(isNumber)) {
      // Years are numbers too, and nobody writes 2,026.
      const numbers = (format ?? { useGrouping: "min2" }) as ChartNumberFormat;
      return place === "axis" ? axisTexts(values, locale, numbers) : values.map((value) => valueText(value, locale, numbers));
    }
  }
  return values.map(String);
};

const xScaleOf = (axis: ChartXAxis, values: readonly ChartX[], hasBars: boolean): ChartScale<any> => {
  const kind = axis.scale ?? (hasBars ? "band" : !values.length ? "point" : values.every(isNumber) ? "linear" : values.every(isChartTime) ? "time" : "point");
  if (kind === "band") return bandScale({ domain: values, paddingInner: axis.bandPadding ?? 0.2 });
  if (kind === "point") return pointScale({ domain: values });
  if (kind === "time") {
    const sorted = (values as ChartTime[]).filter(isChartTime).sort((a, b) => minutesOf(a) - minutesOf(b));
    if (!sorted.length) return pointScale({ domain: values });
    return timeScale({ domain: [(axis.min as ChartTime) ?? sorted[0], (axis.max as ChartTime) ?? sorted.at(-1)!] });
  }
  const [min, max] = [axis.min as number | undefined, axis.max as number | undefined];
  const numbers = values.filter(isNumber);
  return kind === "log" ? logScale({ domain: logDomainOf(numbers, { min, max }) }) : linearScale({ domain: domainOf(numbers, { min, max }) });
};

/** Where every value of a chart with two axes is. Knows nothing of px, colors, or elements. */
export class CartesianModel<T> implements ChartModel<T> {
  readonly series: ChartSeriesInfo[];
  readonly placed: PlacedSeries<T>[];
  readonly visible: PlacedSeries<T>[];
  readonly x: PlacedAxis;
  readonly y: PlacedAxis;
  readonly end: PlacedAxis | null;
  readonly isHorizontal: boolean;
  readonly isEmpty: boolean;
  private readonly values: ChartX[];
  private readonly positions: number[];
  /** Numbers of the rows from the start of the axis to its end. Rows can come in any order. */
  private readonly order: number[];

  constructor(private readonly input: CartesianInput<T>) {
    const { data, series, hidden, stacked, xAxis = {}, yAxis = {}, endAxis, valueTicks, locale } = input;
    this.isHorizontal = input.isHorizontal ?? false;
    this.series = seriesInfo(series, "line");
    const shown = this.series.filter(({ id }) => !hidden.includes(id));
    const kindOf = (s: ChartSeries<T>) => s.kind ?? "line";
    const hasBars = series.some((s) => kindOf(s) === "bar");
    this.values = data.map(input.x);
    const xScale = xScaleOf(xAxis, this.values, hasBars);
    this.positions = "positionAt" in xScale ? data.map((_, i) => (xScale as CategoryScale<ChartX>).positionAt(i)) : this.values.map((value) => xScale.positionOf(value));
    this.order = data.map((_, i) => i).filter((i) => Number.isFinite(this.positions[i]));
    if (this.order.some((i, n) => n > 0 && this.positions[i] < this.positions[this.order[n - 1]])) this.order.sort((a, b) => this.positions[a] - this.positions[b]);

    // What is on top of what. A series without a stack is one of its own.
    const stackOf = (info: ChartSeriesInfo) => {
      const s = series[info.index];
      return s.stack ?? (stacked ? `${kindOf(s)} ${s.axis ?? "start"}` : `\0${info.id}`);
    };
    const stacks = [...new Set(shown.map(stackOf))];
    const reach = new Map<string, { raw: (number | null | undefined)[]; to: StackedValue[]; outer: [up: number, down: number][] | null }>();
    for (const stack of stacks) {
      const members = shown.filter((info) => stackOf(info) === stack);
      const raw = members.map(({ index }) => data.map((row) => series[index].value(row)));
      const splitSigns = kindOf(series[members[0].index]) === "bar";
      const to = stackValues(raw, { asPercent: stacked === "percent", splitSigns });
      members.forEach(({ id }, m) => reach.set(id, { raw: raw[m], to: to[m], outer: null }));
      members.forEach(({ id }, m) => {
        reach.get(id)!.outer = members.length > 1 ? data.map((_, i) => {
          const isLast = (up: boolean) => to.slice(m + 1).every((other) => !other[i] || (up ? other[i]![1] <= other[i]![0] : other[i]![1] >= other[i]![0]));
          return [Number(isLast(true)), Number(isLast(false))];
        }) : null;
      });
    }

    const scaleFor = (side: "start" | "end", axis: ChartYAxis): PlacedAxis => {
      const members = shown.filter(({ index }) => (series[index].axis ?? "start") === side);
      const fromZero = members.some(({ index }) => kindOf(series[index]) !== "line");
      const isStacked = (info: ChartSeriesInfo) => shown.some((other) => other !== info && stackOf(other) === stackOf(info));
      const reached = function* () {
        for (const info of members) {
          const usesFrom = kindOf(series[info.index]) !== "line" || isStacked(info);
          for (const value of reach.get(info.id)!.to) if (value) { yield value[1]; if (usesFrom) yield value[0]; }
        }
        if (side === "start") yield* input.alsoShow ?? [];
      };
      const values = [...reached()];
      const percent = stacked === "percent";
      const scale = axis.scale === "log"
        ? logScale({ domain: logDomainOf(values, axis) })
        : linearScale({ domain: domainOf(values, { min: axis.min, max: axis.max, includeZero: fromZero || axis.includeZero, niceFor: percent && values.every((v) => v >= 0) ? undefined : axis.tickCount ?? valueTicks }) });
      const ticks = values.length ? scale.ticks(axis.tickCount ?? valueTicks) : [];
      const format = axis.format ?? (percent ? { style: "percent" as const } : undefined);
      const labels = axisTexts(ticks.map((tick) => tick.value), locale, percent ? { style: "percent" } : format);
      return { scale, options: axis, ticks: ticks.map((tick, i) => ({ ...tick, label: labels[i], isZero: tick.value === 0 })) };
    };
    this.y = scaleFor("start", yAxis);
    this.end = series.some((s) => s.axis === "end") ? scaleFor("end", endAxis ?? {}) : null;

    const barStacks = stacks.filter((stack) => shown.some((info) => stackOf(info) === stack && kindOf(series[info.index]) === "bar"));
    this.placed = this.series.map((info) => {
      const source = series[info.index];
      const mine = reach.get(info.id);
      const { scale } = source.axis === "end" && this.end ? this.end : this.y;
      // What begins below the axis begins at its start: on a logarithmic one there is no 0.
      const place = (value: number) => { const position = scale.positionOf(value); return Number.isNaN(position) ? 0 : position; };
      const points = mine ? data.map((_, index): PlacedPoint | null => {
        const [value, to, at] = [mine.raw[index], mine.to[index], this.positions[index]];
        if (!isNumber(value) || !to || !Number.isFinite(at) || Number.isNaN(scale.positionOf(to[1]))) return null;
        const isUp = to[1] >= to[0];
        return {
          index, value, at, from: place(to[0]), to: place(to[1]), isOuter: !mine.outer || Boolean(mine.outer[index][isUp ? 0 : 1]),
          ...(stacked === "percent" && { share: Math.abs(to[1] - to[0]) }),
        };
      }) : [];
      return { ...info, source, kind: kindOf(source), points, slot: mine ? barStacks.indexOf(stackOf(info)) : 0, slots: barStacks.length };
    });
    this.visible = this.placed.filter(({ id }) => !hidden.includes(id));
    this.isEmpty = !this.visible.some(({ points }) => points.some(Boolean));

    const isCategory = xScale.kind === "band" || xScale.kind === "point";
    const ticks = data.length ? xScale.ticks(xAxis.tickCount ?? (isCategory ? undefined : xScale.kind === "time" ? 14 : 10)) : [];
    const labels = xTexts({ ...xAxis, scale: xScale.kind }, ticks.map((tick) => tick.value), locale, "axis");
    this.x = { scale: xScale, options: { ...xAxis, scale: xScale.kind }, ticks: ticks.map((tick, i) => ({ ...tick, label: labels[i] })) };
  }

  labelOf(index: number): string { return xTexts(this.x.options as ChartXAxis, [this.values[index]], this.input.locale, "value")[0]; }

  private pointOf({ series, index }: ChartTarget): PlacedPoint | null {
    return index === null ? null : this.visible.find(({ id }) => id === series)?.points[index] ?? null;
  }
  private item(series: PlacedSeries<T>, index: number): ChartItem<T> {
    const point = series.points[index];
    const format = (series.source.axis === "end" ? this.input.endAxis : this.input.yAxis)?.format;
    return {
      series: this.series[series.index], index, row: this.input.data[index], label: this.labelOf(index),
      value: point?.value ?? null, valueText: point ? valueText(point.value, this.input.locale, format) : "", ...(point?.share !== undefined && { share: point.share }),
    };
  }
  itemOf({ series, index }: ChartTarget): ChartItem<T> | null {
    const found = this.visible.find(({ id }) => id === series);
    return found && index !== null && index < this.input.data.length ? this.item(found, index) : null;
  }
  itemsNear({ index }: ChartTarget): ChartItem<T>[] {
    return index === null || index >= this.input.data.length ? [] : this.visible.map((series) => this.item(series, index));
  }

  /** Where the bar of a series is inside its category, from the middle. */
  private barShift({ kind, slot, slots }: PlacedSeries<T>): number { return kind === "bar" ? ((slot + 0.5) / slots - 0.5) * this.x.scale.bandwidth : 0; }
  private turned(at: number, value: number): ChartPoint { return this.isHorizontal ? { x: value, y: at } : { x: at, y: 1 - value }; }

  placeOf(target: ChartTarget): ChartPoint | null {
    if (target.index === null || target.index >= this.positions.length) return null;
    const [point, series] = [this.pointOf(target), this.visible.find(({ id }) => id === target.series)];
    if (point && series) return this.turned(point.at + this.barShift(series), clamp(point.to, 0, 1));
    const ends = this.visible.flatMap((s) => (s.points[target.index!] ? [clamp(s.points[target.index!]!.to, 0, 1)] : []));
    return this.turned(this.positions[target.index], ends.length ? Math.max(...ends) : 0.5);
  }

  /** Between the ends of the axis. A line goes on to the others, but nobody can point at them. */
  private isInside(index: number): boolean { return isOnAxis(this.positions[index]); }
  private hasValue(index: number): boolean { return this.isInside(index) && this.visible.some(({ points }) => points[index]); }
  /** The row nearest to a place on the axis that has a value. */
  private rowAt(at: number): number | null {
    const { order, positions } = this;
    let [low, high] = [0, order.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (positions[order[middle]] < at) low = middle + 1;
      else high = middle;
    }
    let [before, after] = [low - 1, low];
    while (before >= 0 && !this.hasValue(order[before])) before--;
    while (after < order.length && !this.hasValue(order[after])) after++;
    if (before < 0 && after >= order.length) return null;
    if (before < 0) return order[after];
    if (after >= order.length) return order[before];
    return at - positions[order[before]] <= positions[order[after]] - at ? order[before] : order[after];
  }

  nearest(place: ChartPoint, size: { width: number; height: number }): ChartTarget | null {
    const [at, value] = this.isHorizontal ? [place.y, place.x] : [place.x, 1 - place.y];
    const [length, height] = this.isHorizontal ? [size.height, size.width] : [size.width, size.height];
    const index = this.rowAt(at);
    if (index === null) return null;
    let [best, distance] = [null as string | null, Infinity];
    for (const series of this.visible) {
      const point = series.points[index];
      if (!point) continue;
      const [low, high] = series.kind === "line" ? [point.to, point.to] : [Math.min(point.from, point.to), Math.max(point.from, point.to)];
      const isBar = series.kind === "bar";
      const across = isBar ? Math.max(0, Math.abs(at - point.at - this.barShift(series)) - this.x.scale.bandwidth / series.slots / 2) * length : 0;
      // Bars next to each other are told apart by their side alone, so a short one can be reached above its end.
      const along = Math.max(0, low - value, value - high) * height;
      const far = isBar ? across * 1000 + along : along;
      if (far < distance) [best, distance] = [series.id, far];
    }
    return { series: best, index };
  }

  step(from: ChartTarget | null, step: ChartStep): ChartTarget | null {
    const rows = this.order.filter((i) => this.hasValue(i));
    if (!rows.length) return null;
    const seriesAt = (index: number, wanted: string | null) => (wanted && this.pointOf({ series: wanted, index }) ? wanted : this.visible.find(({ points }) => points[index])!.id);
    const now = from?.index != null ? rows.indexOf(from.index) : -1;
    if (step === "first" || step === "last" || now < 0) {
      const index = step === "last" || step === "previous" ? rows.at(-1)! : rows[0];
      return { index, series: seriesAt(index, from?.series ?? null) };
    }
    if (step === "nextSeries" || step === "previousSeries") {
      const here = this.visible.filter(({ points }) => points[from!.index!]).map(({ id }) => id);
      const next = here.indexOf(from!.series ?? "") + (step === "nextSeries" ? 1 : -1);
      return { index: from!.index, series: here[(next + here.length) % here.length] };
    }
    const page = Math.max(2, Math.round(rows.length / 10));
    const move = { next: 1, previous: -1, nextPage: page, previousPage: -page }[step];
    const index = rows[clamp(now + move, 0, rows.length - 1)];
    return { index, series: seriesAt(index, from!.series) };
  }

  table(mostRows: number): ChartTableContent {
    const { data } = this.input;
    let rows = this.order.filter((i) => this.isInside(i));
    const total = rows.length;
    if (total > mostRows) {
      // The highest and the lowest values of every part are in it, as on the screen.
      const picked = new Set<number>();
      for (const { points } of this.visible) {
        const slices = Math.max(1, Math.floor(mostRows / 4 / this.visible.length));
        for (const n of reducePoints(rows.map((i) => this.positions[i]), rows.map((i) => points[i]?.value), slices)) picked.add(rows[n]);
      }
      rows = rows.filter((i) => picked.has(i));
    }
    const cell = (series: PlacedSeries<T>, index: number) => (data[index] === undefined ? "" : this.item(series, index).valueText);
    return { total, header: [this.x.options.title ?? "", ...this.visible.map(({ name }) => name)], rows: rows.map((i) => [this.labelOf(i), ...this.visible.map((s) => cell(s, i))]) };
  }
  get ends(): [string, string] | null { return this.order.length ? [this.labelOf(this.order[0]), this.labelOf(this.order.at(-1)!)] : null; }

  /** The points that are drawn. Of thousands, those that make a difference. */
  drawn(series: PlacedSeries<T>): (PlacedPoint | null)[] {
    const inOrder = this.order.map((i) => series.points[i]);
    if (inOrder.length <= LOTS * 2) return inOrder;
    return reducePoints(this.order.map((i) => this.positions[i]), inOrder.map((point) => point?.to), LOTS / 2).map((n) => inOrder[n]);
  }
}
