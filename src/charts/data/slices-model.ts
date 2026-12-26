import type { ChartPoint } from "../shape/curve-paths.ts";
import { pointOnCircle, type ArcShape, type ShapeBounds } from "../shape/arc-path.ts";
import { clamp } from "../scale/chart-scale.ts";
import { valueText, type ChartNumberFormat } from "../text/number-text.ts";
import { seriesInfo, type ChartItem, type ChartModel, type ChartSeriesInfo, type ChartStep, type ChartTableContent } from "./chart-model.ts";
import type { ChartTarget } from "./chart-state.ts";

export interface SlicesInput<T> {
  data: readonly T[];
  id: (row: T) => string;
  name: (row: T) => string;
  value: (row: T) => number;
  hidden: readonly string[];
  format?: ChartNumberFormat;
  locale: string;
  startAngle: number;
  endAngle: number;
  innerRadius: number;
  bounds: ShapeBounds;
}
export interface Slice {
  info: ChartSeriesInfo;
  shape: Pick<ArcShape, "startAngle" | "endAngle">;
  share: number;
  /** The middle of the slice, as a part of the box around the chart. */
  center: ChartPoint;
}
/** The circle has this radius in the SVG. */
export const RADIUS = 100;

/** A pie: every row is a slice, and a slice is what gets a color, a name in the legend, and a place in the state. */
export class SlicesModel<T> implements ChartModel<T> {
  readonly series: ChartSeriesInfo[];
  readonly slices: Slice[];
  readonly isEmpty: boolean;

  constructor(private readonly input: SlicesInput<T>) {
    const { data, hidden, startAngle, endAngle, innerRadius, bounds } = input;
    this.series = seriesInfo(data.map((row) => ({ id: input.id(row), name: input.name(row) })), "slice");
    // Less than nothing has no place in a whole.
    const values = data.map((row, i) => { const value = input.value(row); return hidden.includes(this.series[i].id) || !(value > 0) ? 0 : value; });
    const sum = values.reduce((a, b) => a + b, 0);
    let at = startAngle;
    this.slices = this.series.flatMap((info, i) => {
      if (!values[i]) return [];
      const share = values[i] / sum;
      const shape = { startAngle: at, endAngle: (at += share * (endAngle - startAngle)) };
      // In a ring the middle of its width, and in a pie further out, where slices are wide.
      const { x, y } = pointOnCircle((shape.startAngle + shape.endAngle) / 2, RADIUS * (innerRadius ? (1 + innerRadius) / 2 : 0.65));
      return [{ info, shape, share, center: { x: (x - bounds.left) / bounds.width, y: (y - bounds.top) / bounds.height } }];
    });
    this.isEmpty = !this.slices.length;
  }

  private sliceOf({ series }: ChartTarget): Slice | undefined { return this.slices.find(({ info }) => info.id === series); }
  private item({ info, share }: Slice): ChartItem<T> {
    const row = this.input.data[info.index];
    const value = this.input.value(row);
    return { series: info, index: info.index, row, label: info.name, value, valueText: valueText(value, this.input.locale, this.input.format), share };
  }
  itemOf(target: ChartTarget): ChartItem<T> | null { const slice = this.sliceOf(target); return slice ? this.item(slice) : null; }
  itemsNear(target: ChartTarget): ChartItem<T>[] { const item = this.itemOf(target); return item ? [item] : []; }
  placeOf(target: ChartTarget): ChartPoint | null { return this.sliceOf(target)?.center ?? null; }

  nearest(place: ChartPoint): ChartTarget | null {
    const { bounds, innerRadius } = this.input;
    const [x, y] = [bounds.left + place.x * bounds.width, bounds.top + place.y * bounds.height];
    const far = Math.hypot(x, y) / RADIUS;
    if (far > 1.15 || far < innerRadius * 0.7) return null;
    const angle = (Math.atan2(x, -y) * 180) / Math.PI;
    const found = this.slices.find(({ shape }) => [angle - 360, angle, angle + 360].some((turn) => turn >= shape.startAngle && turn < shape.endAngle));
    return found ? { series: found.info.id, index: found.info.index } : null;
  }
  step(from: ChartTarget | null, step: ChartStep): ChartTarget | null {
    const { length } = this.slices;
    if (!length) return null;
    const now = this.slices.findIndex(({ info }) => info.id === from?.series);
    const isBack = step === "previous" || step === "previousSeries" || step === "previousPage";
    // A circle has no end, so it goes round.
    const next = step === "first" || (now < 0 && !isBack && step !== "last") ? 0 : step === "last" || now < 0 ? length - 1 : (now + (isBack ? -1 : 1) + length) % length;
    const { info } = this.slices[clamp(next, 0, length - 1)];
    return { series: info.id, index: info.index };
  }
  table(): ChartTableContent {
    const percent = (share: number) => valueText(share, this.input.locale, { style: "percent", maximumFractionDigits: 1 });
    return { total: this.slices.length, header: ["", "", "%"], rows: this.slices.map((slice) => { const item = this.item(slice); return [item.label, item.valueText, percent(slice.share)]; }) };
  }
  get ends(): null { return null; }
}
