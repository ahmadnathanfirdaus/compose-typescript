import type { Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider } from "../../runtime/composition-local.ts";
import { DisposableEffect, SideEffect } from "../../runtime/effects.ts";
import { remember, rememberId, rememberUpdatedState } from "../../runtime/remember.ts";
import { Element } from "../../foundation/element.ts";
import { Modifier, px, type ModifierChain } from "../../style/modifier.ts";
import type { AxesModel } from "../data/axes-model.ts";
import { modifierFor, type ChartModel, type ChartSeriesInfo } from "../data/chart-model.ts";
import { rememberChartState, type ChartState } from "../data/chart-state.ts";
import { useChartCss } from "./chart-css.ts";
import { LocalChart, type ChartProps, type ChartScope } from "./chart-context.ts";
import { LegendList } from "./chart-legend.ts";
import type { ChartMotion } from "./chart-motion.ts";
import { ChartPatterns } from "./chart-patterns.ts";
import { DataTable } from "./chart-table.ts";
import { TooltipBox } from "./chart-tooltip.ts";
import { plotInput } from "./plot-input.ts";

export interface FrameOptions<T> {
  model: ChartModel<T>;
  state: ChartState;
  height: number;
  ownModifier?: (series: ChartSeriesInfo) => ModifierChain | undefined;
  /** What lies in the plot, one layer on top of the other. */
  plot: Content;
  /** What lies around it: axes. */
  around?: Content;
  /** Room for the last label of an axis, in em. */
  endRoom?: number;
  isRound?: boolean;
  /** The categories go from top to bottom, so the arrow keys do too. */
  isTurned?: boolean;
}

/** The state of a caller, or one of its own. */
export const rememberStateOf = (state: ChartState | undefined): ChartState => {
  const own = rememberChartState();
  return state ?? own;
};

/** "Income, Costs. January – December": what can be said without knowing a language. */
const summaryOf = <T>({ summary }: ChartProps<T>, { series, ends }: ChartModel<T>): string =>
  summary ?? [series.map(({ name }) => name).join(", "), ends && (ends[0] === ends[1] ? ends[0] : ends.join(" – "))].filter(Boolean).join(". ");

const BlankLegend = <T>({ legendModifier, legendItemModifier }: ChartProps<T>): void => {
  const series = { id: "", name: "", index: 0, count: 0, isHidden: false, isFaded: false, modifier: Modifier };
  Element("div", { modifier: Modifier.then(legendModifier).css({ visibility: "hidden" }), attrs: { "data-k-legend": "", "aria-hidden": "true" } }, () => Element("span", { modifier: modifierFor(legendItemModifier, series), text: "\u00a0" }));
};

/** Internal: what is the same around every kind of chart: the legend, the plot with its keyboard, the tooltip, and the table. */
export const ChartFrame = <T>(p: ChartProps<T>, { model, state, height, ownModifier = () => undefined, plot, around, endRoom, isRound, isTurned = false }: FrameOptions<T>): void => {
  useChartCss();
  const motion = remember((): ChartMotion => ({ isReady: false }));
  motion.spec = p.animationSpec;
  const scope: ChartScope<T> = { props: p, model, state, motion, ownModifier, id: rememberId("chart") };
  const latest = rememberUpdatedState<ChartScope>(scope);
  const isInteractive = p.isInteractive !== false && !model.isEmpty;
  const input = remember(isTurned, isRound, () => plotInput(latest, isTurned, (plotElement) => (isRound ? plotElement.querySelector("[data-k-round]") ?? plotElement : plotElement)));
  const hasLegend = p.legend !== "none" && (model.series.length ? p.legend !== undefined || model.series.length > 1 : Boolean(isRound && p.placeholder));
  const isWaiting = model.isEmpty && p.placeholder !== undefined;
  // The names of slices come with the data. Until then there is an empty line.
  const Legend = () => (model.series.length ? LegendList() : BlankLegend(p));
  const label = [p.contentDescription, model.isEmpty ? "" : summaryOf(p, model)].filter(Boolean).join(". ");

  CompositionLocalProvider([LocalChart.provides(scope)], () => {
    Element("figure", { modifier: Modifier.attr("data-k-chart", "").style({ "--k-plot": px(p.height ?? height) }).then(p.modifier) }, () => {
      p.header?.();
      if (hasLegend && p.legend !== "bottom") Legend();
      ChartPatterns();
      Element("div", { modifier: endRoom ? Modifier.style({ "--k-end-room": `${endRoom}em` }) : Modifier, attrs: { "data-k-frame": "" } }, () => {
        Element("div", {
          modifier: (isInteractive ? input : Modifier).then(p.plotModifier),
          attrs: {
            "data-k-plot": "", "data-k-round-plot": isRound ? "" : null, "data-k-clickable": isInteractive && p.onItemClick ? "" : null,
            // Screen readers hand the arrow keys on to an application, and keep them to themselves anywhere else.
            role: isInteractive ? "application" : model.isEmpty && !isWaiting ? "group" : "img", tabindex: isInteractive ? 0 : null, "aria-label": label, "aria-roledescription": p.texts?.roleDescription,
          },
        }, () => {
          // The words for no data have to be read aloud, and a picture would hide them.
          const instead = isWaiting ? p.placeholder : model.isEmpty && p.empty;
          plot();
          if (instead) Element("div", { attrs: { "data-k-empty": "" } }, instead);
          if (isInteractive) TooltipBox();
        });
        around?.();
      });
      if (hasLegend && p.legend === "bottom") Legend();
      DataTable();
    });
  });
  SideEffect(() => { motion.axes = "isHorizontal" in model ? (model as unknown as AxesModel) : undefined; });
  // After the shapes were put in their place for the first time.
  DisposableEffect(motion, () => { motion.isReady = true; });
};
