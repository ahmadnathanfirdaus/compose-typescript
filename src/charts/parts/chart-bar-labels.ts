import { key } from "../../runtime/composer.ts";
import { Element } from "../../foundation/element.ts";
import { stepFor } from "../frame/chart-css.ts";
import { modifierFor, type ChartItem, type ChartItemState, type ChartPartModifier } from "../data/chart-model.ts";
import type { PlacedPoint, PlacedSeries } from "../data/cartesian-model.ts";
import { LocalChart, seriesModifier, stateOf } from "../frame/chart-context.ts";
import { moves, percent } from "../frame/chart-motion.ts";
import { textWidth } from "../text/text-width.ts";
import { seriesFor } from "./chart-bars.ts";
import { rememberAxes } from "./chart-layer.ts";

export interface ChartBarLabelState extends ChartItemState {
  /** On the bar, because others lie on top of each other there. Otherwise at its end, on what is behind the chart. */
  isInside: boolean;
}
export interface ChartBarLabelsProps {
  /** Ids of the series to label. By default all of the kind "bar". */
  series?: readonly string[];
  /** What stands there, or null for nothing. The default is the value in the language of the page. */
  text?: (item: ChartItem<any>) => string | null;
  /**
   * For each number. The text has the color of its series to begin with, so `currentColor` in Modifier.color() is that color. Give a size of the text to the
   * chart or to `plotModifier`, because it decides which numbers fit.
   */
  modifier?: ChartPartModifier<ChartBarLabelState>;
  /** The same as for ChartBars. */
  maxSize?: number;
}

/** A little air on both sides, in em. */
const AIR = 0.1;

/**
 * Numbers on bars: at the end of a bar, or in the middle of its part where bars lie on top of each other. One that has no room is not there. The tooltip and
 * the table have it. Screen readers do not get these, because they have the table.
 */
export const ChartBarLabels = (p: ChartBarLabelsProps): void => {
  const series = seriesFor(["bar"], p.series);
  if (!series.length) return;
  Element("div", { attrs: { "data-k-bar-labels": "", "aria-hidden": "true" } }, () => {
    for (const each of series) key(each.id, () => SeriesLabels(p, each, series.some((other) => other !== each && other.slot === each.slot)));
  });
};

const SeriesLabels = (p: ChartBarLabelsProps, series: PlacedSeries<unknown>, isInside: boolean): void => {
  const { model } = LocalChart.current;
  const seen = new Map<string, number>();
  const labels = series.points.flatMap((point) => {
    const item = point && model.itemOf({ series: series.id, index: point.index });
    const text = item && (p.text ? p.text(item) : item.valueText);
    if (!text) return [];
    const count = seen.get(item.label) ?? 0;
    seen.set(item.label, count + 1);
    return [{ id: `${item.label} ${count}`, point, text }];
  });
  // All or none, or it would look as if some values were missing. Where a part is not high enough, each decides for itself.
  const width = Math.max(0, ...labels.map(({ text }) => textWidth(text))) + AIR;
  for (const { id, point, text } of labels) key(id, () => BarLabel(p, series, point, text, isInside, width));
};

const BarLabel = ({ modifier, maxSize }: ChartBarLabelsProps, series: PlacedSeries<unknown>, point: PlacedPoint, text: string, isInside: boolean, width: number): void => {
  const scope = LocalChart.current;
  const { x: { scale: { bandwidth } }, isHorizontal } = rememberAxes();
  const { slot, slots } = series;
  const info = scope.model.series[series.index];
  const isPositive = point.to >= point.from;
  // At the end of a bar there is room up to the next one. On a bar there is only the bar.
  const size = isInside && maxSize !== undefined ? `min(${percent(bandwidth / slots)},${maxSize}px)` : percent(bandwidth / slots);
  const own = maxSize === undefined ? size : `min(${percent(bandwidth / slots)},${maxSize}px)`;
  const [across, thick] = isHorizontal ? ["top", "height"] : ["inset-inline-start", "width"];
  const kind = isInside ? "inside" : isHorizontal ? (isPositive ? "end" : "start") : isPositive ? "above" : "below";
  const to = [point.at, Math.min(point.from, point.to), Math.max(point.from, point.to)];
  const placeOf = ([at, low, high]: readonly number[]): Record<string, string> => {
    const beside: Record<string, string> = { [across]: `calc(${percent(at)} + ${slot - slots / 2 + 0.5}*${own} - ${size}/2)`, [thick]: size };
    if (isInside) return { ...beside, ...(isHorizontal ? { "inset-inline-start": percent(low), width: percent(high - low) } : { bottom: percent(low), height: percent(high - low) }) };
    if (isHorizontal) return { ...beside, ...(isPositive ? { "inset-inline-start": percent(high), width: percent(1 - high) } : { "inset-inline-end": percent(1 - low), width: percent(low) }) };
    return { ...beside, ...(isPositive ? { bottom: percent(high) } : { top: percent(1 - low) }) };
  };
  const moved = moves(`${kind} ${to.join(" ")}`, {
    motion: scope.motion, to, start: [point.at, point.from, point.from], write: ({ style }, now) => { for (const [name, value] of Object.entries(placeOf(now))) style.setProperty(name, value); },
  });
  Element("div", { modifier: seriesModifier(scope, info).style(placeOf(to)).then(moved), attrs: { "data-k-bar-label": kind } }, () => {
    Element("span", { attrs: { "data-k-from": !isHorizontal || isInside ? stepFor(width) : null, "data-k-plate": isInside ? "" : null } }, () => {
      Element("span", { modifier: modifierFor(modifier, { ...stateOf(scope, info, point.index), isInside }), text });
    });
  });
};
