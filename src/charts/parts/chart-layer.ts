import type { Content } from "../../runtime/composer.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { Modifier } from "../../style/modifier.ts";
import type { AxesModel } from "../data/axes-model.ts";
import type { ChartItemState, ChartSeriesInfo } from "../data/chart-model.ts";
import type { ChartState } from "../data/chart-state.ts";
import type { ChartX } from "../data/cartesian-model.ts";
import { LocalChart, stateOf } from "../frame/chart-context.ts";

/** Internal: the axes of the chart around this part. */
export const rememberAxes = (): AxesModel => {
  const { model } = LocalChart.current;
  if (!("isHorizontal" in model)) throw new Error("This part needs a chart with axes, such as BasicChart.");
  return model as AxesModel;
};

export interface ChartLayerProps extends WithModifier {
  /** Coordinates from 0 to `width` and `height`, stretched over the whole plot. Without it, use percentages and px. */
  viewBox?: { width: number; height: number };
  /** Cuts off what is outside of the plot. */
  isClipped?: boolean;
}
/**
 * An SVG element over the whole plot, for shapes of your own. Places are percentages from rememberChartPlaces(), and sizes such as a radius are px, so it is right
 * in every width. In right-to-left pages it is mirrored like everything else, so do not put text into it.
 */
export const ChartLayer = ({ viewBox, isClipped, modifier }: ChartLayerProps, content: Content): void => {
  Element("svg", {
    modifier: Modifier.attr("data-k-layer", "").then(modifier),
    attrs: { "aria-hidden": "true", "data-k-clip": isClipped ? "" : null, ...(viewBox && { viewBox: `0 0 ${viewBox.width} ${viewBox.height}`, preserveAspectRatio: "none" }) },
  }, content);
};

export interface ChartPlaces {
  state: ChartState;
  series: readonly ChartSeriesInfo[];
  isHorizontal: boolean;
  /** Where a value of the axis of categories is, from 0 at the start to 1. For a category, its middle. */
  positionOfX: (value: ChartX) => number;
  /** How much of the axis a category gets. 0 when there are no bars. */
  bandwidth: number;
  /** Where a value is, from 0 at the bottom to 1 at the top. */
  positionOfY: (value: number, axis?: "start" | "end") => number;
  /** Whether something is highlighted or faded. Runs the caller again when that changes. */
  stateOf: (series: ChartSeriesInfo, index: number | null) => ChartItemState;
}
/** For marks of your own inside a BasicChart: from values to places. */
export const rememberChartPlaces = (): ChartPlaces => {
  const scope = LocalChart.current;
  const { x, y, end, isHorizontal, series } = rememberAxes();
  return {
    state: scope.state, series, isHorizontal, bandwidth: x.scale.bandwidth,
    positionOfX: (value) => x.scale.positionOf(value), positionOfY: (value, axis) => (axis === "end" && end ? end : y).scale.positionOf(value),
    stateOf: (info, index) => stateOf(scope, info, index),
  };
};
