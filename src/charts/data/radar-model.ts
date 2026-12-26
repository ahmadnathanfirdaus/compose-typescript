import type { ModifierChain } from "../../style/modifier.ts";
import { domainOf, linearScale } from "../scale/linear-scale.ts";
import { pointOnCircle } from "../shape/arc-path.ts";
import type { ChartPoint } from "../shape/curve-paths.ts";
import { axisTexts, valueText, type ChartNumberFormat } from "../text/number-text.ts";
import { seriesInfo, type ChartItem, type ChartModel, type ChartSeriesInfo, type ChartStep, type ChartTableContent } from "./chart-model.ts";
import type { ChartTarget } from "./chart-state.ts";
import { RADIUS } from "./slices-model.ts";

export interface RadarSeries<T> {
  name: string;
  id?: string;
  /** null leaves this corner out. */
  value: (row: T) => number | null | undefined;
  /** For everything that belongs to this series, also in the legend: Modifier.color() gives it its color. */
  modifier?: ModifierChain;
}
export interface RadarInput<T> {
  data: readonly T[];
  label: (row: T) => string;
  series: readonly RadarSeries<T>[];
  min: number;
  max?: number;
  rings: number;
  format?: ChartNumberFormat;
  hidden: readonly string[];
  locale: string;
}
export interface RadarShape {
  info: ChartSeriesInfo;
  /** From the middle, 0 to 1. NaN for a value that is missing. */
  reach: number[];
}

/** Several numbers of the same thing, each on an axis of its own from the middle. */
export class RadarModel<T> implements ChartModel<T> {
  readonly series: ChartSeriesInfo[];
  readonly shapes: RadarShape[];
  readonly labels: string[];
  readonly rings: { reach: number; label: string }[];
  readonly isEmpty: boolean;

  constructor(private readonly input: RadarInput<T>) {
    const { data, series, hidden, min, max, rings, locale, format } = input;
    this.series = seriesInfo(series, "line");
    this.labels = data.map(input.label);
    const shown = this.series.filter(({ id }) => !hidden.includes(id));
    const values = shown.flatMap(({ index }) => data.map((row) => series[index].value(row) ?? NaN));
    const scale = linearScale({ domain: domainOf(values, { min, max, niceFor: rings }) });
    const ticks = scale.ticks(rings).filter(({ position }) => position > 0.001);
    const texts = axisTexts(ticks.map(({ value }) => value), locale, format);
    this.rings = ticks.map(({ position }, i) => ({ reach: position, label: texts[i] }));
    this.shapes = shown.map((info) => ({ info, reach: data.map((row) => { const value = series[info.index].value(row); return typeof value === "number" ? Math.min(1, Math.max(0, scale.positionOf(value))) : NaN; }) }));
    this.isEmpty = !data.length || !values.some(Number.isFinite);
  }

  angleOf(index: number): number { return (index * 360) / this.labels.length; }
  itemOf({ series, index }: ChartTarget): ChartItem<T> | null {
    const info = this.series.find(({ id }) => id === series);
    if (!info || index === null || index >= this.labels.length) return null;
    const row = this.input.data[index];
    const value = this.input.series[info.index].value(row) ?? null;
    return { series: info, index, row, label: this.labels[index], value, valueText: value === null ? "" : valueText(value, this.input.locale, this.input.format) };
  }
  itemsNear({ index }: ChartTarget): ChartItem<T>[] { return this.shapes.flatMap(({ info }) => this.itemOf({ series: info.id, index }) ?? []); }
  placeOf({ series, index }: ChartTarget): ChartPoint | null {
    if (index === null || index >= this.labels.length) return null;
    const reach = this.shapes.find(({ info }) => info.id === series)?.reach[index] ?? Math.max(0, ...this.shapes.map((shape) => shape.reach[index] || 0));
    const { x, y } = pointOnCircle(this.angleOf(index), (reach || 0) / 2);
    return { x: 0.5 + x, y: 0.5 + y };
  }
  nearest(place: ChartPoint): ChartTarget | null {
    const [x, y] = [(place.x - 0.5) * 2, (place.y - 0.5) * 2];
    if (this.isEmpty || Math.hypot(x, y) > 1.3) return null;
    const count = this.labels.length;
    const index = Math.round((((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360) / (360 / count)) % count;
    const far = Math.hypot(x, y);
    const [best] = this.shapes.filter(({ reach }) => !Number.isNaN(reach[index])).toSorted((a, b) => Math.abs(a.reach[index] - far) - Math.abs(b.reach[index] - far));
    return { series: best?.info.id ?? null, index };
  }
  step(from: ChartTarget | null, step: ChartStep): ChartTarget | null {
    const count = this.labels.length;
    if (!count || !this.shapes.length) return null;
    const ids = this.shapes.map(({ info }) => info.id);
    const own = Math.max(0, ids.indexOf(from?.series ?? ""));
    if (from?.index != null && (step === "nextSeries" || step === "previousSeries")) return { index: from.index, series: ids[(own + (step === "nextSeries" ? 1 : -1) + ids.length) % ids.length] };
    const isBack = step === "previous" || step === "previousPage";
    const index = step === "last" || (from?.index == null && isBack) ? count - 1 : step === "first" || from?.index == null ? 0 : (from.index + (isBack ? -1 : 1) + count) % count;
    return { index, series: ids[own] };
  }
  table(): ChartTableContent {
    return {
      total: this.labels.length, header: ["", ...this.shapes.map(({ info }) => info.name)],
      rows: this.labels.map((label, index) => [label, ...this.shapes.map(({ info }) => this.itemOf({ series: info.id, index })!.valueText)]),
    };
  }
  get ends(): [string, string] | null { return null; }
  /** In the SVG, whose circle has the radius 100. */
  pointAt(index: number, reach: number): ChartPoint { return pointOnCircle(this.angleOf(index), reach * RADIUS); }
}
