import { key } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import { Element } from "../../foundation/element.ts";
import { Modifier } from "../../style/modifier.ts";
import { CartesianModel, isOnAxis, type PlacedSeries } from "../data/cartesian-model.ts";
import { modifierFor, type ChartModel, type ChartPartModifier, type ChartSeriesInfo } from "../data/chart-model.ts";
import { LocalChart, seriesModifier, stateOf } from "../frame/chart-context.ts";
import { moves, percent } from "../frame/chart-motion.ts";
import { ChartLayer, rememberAxes } from "./chart-layer.ts";
import { LeavingBars, type ShownBar } from "./leaving-bars.ts";

export interface ChartBarsProps {
  /** Ids of the series to draw. By default all of the kind "bar". */
  series?: readonly string[];
  modifier?: ChartPartModifier;
  /** Rounds the corners at the end of a bar, and never those on the zero line. In px. */
  radius?: number;
  /** Bars do not get wider than this, in px, however much room there is. */
  maxSize?: number;
  /** Between bars of the same category that are next to each other, in px. */
  gap?: number;
  /** Between bars on top of each other, in px. */
  stackGap?: number;
}

const write = (element: Element, [x, y, width, height]: readonly number[]) => {
  for (const [name, n] of Object.entries({ x, y, width, height })) element.setAttribute(name, percent(n));
};

/** Internal: the series that a part draws. */
export const seriesFor = (kinds: readonly string[], ids?: readonly string[]): PlacedSeries<unknown>[] => {
  const model = rememberAxes();
  if (!(model instanceof CartesianModel)) throw new Error("Bars, lines, and areas need a BasicChart, or one of the charts made of it.");
  return model.visible.filter((series) => (ids ? ids.includes(series.id) : kinds.includes(series.kind)));
};

/** Bars, next to each other or on top of each other, upright or from the start to the end. */
export const ChartBars = (p: ChartBarsProps): void => {
  const { model, motion } = LocalChart.current;
  const { x: { scale: { bandwidth } } } = rememberAxes();
  const series = seriesFor(["bar"], p.series);
  const leaving = remember(() => new LeavingBars());
  const bars = leaving.merge(new Map(series.map((each) => [each.id, barsOf(model, each, bandwidth)])), motion);
  // One whose series is not part of the data any more has no color either.
  const drawn = model.series.filter(({ id }) => bars.get(id)?.size);
  if (!drawn.length) return;
  // A bar that is longer than the axis is cut off at its end.
  const isClipped = series.some(({ points }) => points.some((point) => point && !(isOnAxis(point.from) && isOnAxis(point.to))));
  ChartLayer({ isClipped }, () => {
    for (const info of drawn) key(info.id, () => SeriesBars(p, info, [...bars.get(info.id)!.values()], (bar) => leaving.remove(bar)));
  });
};

/** By name, so a bar stays the same one when the order changes. Two can have the same name. */
const barsOf = (model: ChartModel, series: PlacedSeries<unknown>, bandwidth: number): Map<string, ShownBar> => {
  const bars = new Map<string, ShownBar>();
  for (const point of series.points) {
    if (!point) continue;
    const name = model.itemOf({ series: series.id, index: point.index })!.label;
    let count = 0;
    while (bars.has(`${name} ${count}`)) count++;
    bars.set(`${name} ${count}`, { id: `${name} ${count}`, point, series, bandwidth, isLeaving: false });
  }
  return bars;
};

const SeriesBars = (p: ChartBarsProps, info: ChartSeriesInfo, bars: readonly ShownBar[], onGone: (bar: ShownBar) => void): void => {
  const scope = LocalChart.current;
  Element("g", { modifier: seriesModifier(scope, info) }, () => {
    for (const bar of bars) key(bar.id, () => Bar(p, info, bar, onGone));
  });
};

const Bar = ({ modifier, radius = 0, maxSize, gap = 0, stackGap = 0 }: ChartBarsProps, info: ChartSeriesInfo, bar: ShownBar, onGone: (bar: ShownBar) => void): void => {
  const scope = LocalChart.current;
  const { isHorizontal } = rememberAxes();
  const { point, bandwidth, isLeaving, series: { slot, slots } } = bar;
  const [low, size] = [Math.min(point.from, point.to), Math.abs(point.to - point.from)];
  const isPositive = point.to >= point.from;
  const start = point.at - bandwidth / 2;
  const box = (from: number, length: number) => (isHorizontal ? [from, start, length, bandwidth] : [start, 1 - from - length, bandwidth, length]);
  const to = isLeaving ? box(point.from, 0) : box(low, size);

  // The box has the length of the bar and the width of its category. The bar in it is twice as long, and the box cuts it off, so only one end is round.
  const space = slots > 1 ? gap : 0;
  const [across, thick] = isHorizontal ? ["y", "height"] : ["x", "width"];
  const [along, long] = isHorizontal ? ["x", "width"] : ["y", "height"];
  const isAtStart = isPositive !== isHorizontal;
  const inset = point.isOuter ? 0 : stackGap;
  const slotAt = [slot - slots / 2, 1 / slots];
  const placeOf = ([offset, part]: readonly number[]): Record<string, string> => {
    const width = maxSize === undefined ? percent(part) : `min(${percent(part)},${maxSize}px)`;
    return { [across]: `calc(50% + ${Math.round(offset * 1000) / 1000}*${width} + ${space / 2}px)`, [thick]: `calc(${width} - ${space}px)` };
  };
  // When a series next to it comes or goes, a bar makes room.
  const makesRoom = moves(slotAt.join(" "), { motion: scope.motion, to: slotAt, write: ({ style }, now) => { for (const [name, value] of Object.entries(placeOf(now))) style.setProperty(name, value); } });
  const placed = Modifier.style({ ...placeOf(slotAt), ...(inset && { [along]: isAtStart ? `${inset}px` : `calc(-100% - ${inset}px)` }) });
  const move = moves(`${isLeaving} ${to.join(" ")}`, { motion: scope.motion, to, start: box(point.from, 0), write, onEnd: isLeaving ? () => onGone(bar) : undefined });
  Element("svg", { modifier: Modifier.then(move), attrs: { x: percent(to[0]), y: percent(to[1]), width: percent(to[2]), height: percent(to[3]) } }, () => {
    Element("rect", {
      modifier: placed.then(makesRoom).then(modifierFor(modifier, stateOf(scope, info, isLeaving ? -1 : point.index))),
      attrs: {
        "data-k-chart-bar": "", rx: point.isOuter && radius ? radius : null,
        [across]: percent(slot / slots), [thick]: percent(1 / slots), [along]: isAtStart ? null : "-100%", [long]: "200%",
      },
    });
  });
};
