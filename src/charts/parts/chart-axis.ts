import { key } from "../../runtime/composer.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { AxesModel } from "../data/axes-model.ts";
import type { ChartXAxis, PlacedAxis } from "../data/cartesian-model.ts";
import { LocalChart } from "../frame/chart-context.ts";
import { percent } from "../frame/chart-motion.ts";
import { isChartTime } from "../text/time-text.ts";
import { planLabels, reachOf } from "./axis-labels.ts";
import { ChartLayer, rememberAxes } from "./chart-layer.ts";
import { movesWithAxis, tickKeys } from "./moved-ticks.ts";

export type ChartSide = "bottom" | "start" | "end";
export interface ChartAxisProps extends WithModifier {
  side: ChartSide;
  titleModifier?: ModifierChain;
}

/** Internal: which axis is on a side. With bars from left to right, the categories are at the start. */
export const axisAt = ({ x, y, end, isHorizontal }: AxesModel, side: ChartSide): PlacedAxis | null =>
  side === "end" ? (isHorizontal ? null : end) : (side === "bottom") !== isHorizontal ? x : y;

const canTurn = ({ options, ticks, scale }: PlacedAxis): boolean => {
  const { whenNarrow = "auto" } = options as ChartXAxis;
  return whenNarrow === "turned" || (whenNarrow === "auto" && scale.kind === "band" && ticks.some(({ value }) => typeof value === "string" && !isChartTime(value)));
};
/** The categories of horizontal bars begin at the top, and values at the bottom. */
const goesDown = ({ scale }: PlacedAxis): boolean => scale.kind === "band" || scale.kind === "point";

/**
 * The labels of an axis, as text of the page: they are not stretched with the shapes, and the axis is as wide as they need it. Give the size of the text to
 * this `modifier`, because how many labels fit is measured in it. Screen readers get the table instead.
 */
export const ChartAxis = ({ side, modifier, titleModifier }: ChartAxisProps): void => {
  const scope = LocalChart.current;
  const axis = axisAt(rememberAxes(), side);
  if (!axis || axis.options.isVisible === false) return;
  const { ticks, options } = axis;
  const isBottom = side === "bottom";
  if (options.title) Element("div", { modifier: titleModifier, attrs: { "data-k-axis-title": side, "aria-hidden": "true" }, text: options.title });
  // Without data there is nothing to say, but the chart stays as high as it will be.
  if (!ticks.length && !isBottom) return;
  const isShortened = (options as ChartXAxis).whenNarrow === "shortened";
  const plan = isBottom && !isShortened && ticks.length ? planLabels(ticks, canTurn(axis)) : null;
  const isDownwards = goesDown(axis);
  const keys = tickKeys(ticks);
  Element("div", { modifier, attrs: { "data-k-axis": side, "aria-hidden": "true" } }, () => {
    Element("div", { modifier: plan?.flat != null ? Modifier.style({ "--k-reach": `${reachOf(ticks)}em` }) : undefined, attrs: { "data-k-labels": "", "data-k-flat": plan?.flat } }, () => {
      if (!ticks.length) Element("span", { text: "\u00a0" });
      ticks.forEach(({ label, position, value }, i) => key(keys[i], () => {
        const place = isBottom ? Modifier.style({ "--k-at": percent(position), ...(isShortened && { "max-width": `calc(${percent(1 / ticks.length)} - .5em)` }) })
          : Modifier.style({ top: percent(isDownwards ? position : 1 - position) });
        const moved = movesWithAxis(scope, axis, value, position, ({ style }, now) => (isBottom ? style.setProperty("--k-at", percent(now)) : style.setProperty("top", percent(isDownwards ? now : 1 - now))));
        Element("span", { modifier: place.then(moved), attrs: { "data-k-from": plan?.from[i] }, text: label });
      }));
    });
  });
};

export interface ChartAxisLineProps extends WithModifier {
  side: ChartSide;
  /** How long the small lines at the labels are, in px. The default is 0, for none. */
  tickSize?: number;
}
/** The line of an axis, at the edge of the shapes, with a small line for each label. Between bars it is where one category ends. */
export const ChartAxisLine = ({ side, tickSize = 0, modifier }: ChartAxisLineProps): void => {
  const scope = LocalChart.current;
  const axis = axisAt(rememberAxes(), side);
  if (!axis || axis.options.isVisible === false) return;
  const { ticks, scale } = axis;
  if (!ticks.length) return;
  const isBottom = side === "bottom";
  const step = scale.kind === "band" && ticks.length > 1 ? Math.abs(ticks[1].position - ticks[0].position) : 0;
  const isDownwards = isBottom || goesDown(axis);
  const placeOf = (position: number) => percent(isDownwards ? position : 1 - position);
  // Every category has a line on both sides.
  const marks = ticks.map(({ position, value }) => ({ value, position: position - step / 2 }));
  const from = isBottom ? planLabels(ticks, canTurn(axis)).from : [];
  const keys = tickKeys(ticks);
  const [across, along] = isBottom ? (["x", "y"] as const) : (["y", "x"] as const);
  const mark = (position: number) => ({ [`${across}1`]: placeOf(position), [`${across}2`]: placeOf(position), [`${along}1`]: "0", [`${along}2`]: String(side === "start" ? -tickSize : tickSize) });
  ChartLayer({}, () => Element("svg", { modifier: Modifier.css({ overflow: "visible" }), attrs: { [along]: side === "start" ? "0%" : "100%" } }, () => {
    Element("line", { modifier, attrs: { "data-k-rule": "mark", [`${across}1`]: "0%", [`${across}2`]: "100%" } });
    if (!tickSize) return;
    marks.forEach(({ position, value }, i) => key(keys[i], () => {
      const moved = movesWithAxis(scope, axis, value, position + step / 2, (element, now) => { for (const end of [1, 2]) element.setAttribute(`${across}${end}`, placeOf(now - step / 2)); });
      Element("line", { modifier: Modifier.then(modifier).then(moved), attrs: { "data-k-rule": "mark", "data-k-from": from[i], ...mark(position) } });
    }));
    if (step) Element("line", { modifier, attrs: { "data-k-rule": "mark", ...mark(marks.at(-1)!.position + step) } });
  }));
};
