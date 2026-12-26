import { Element, type WithModifier } from "../../foundation/element.ts";
import { LocalChart } from "../frame/chart-context.ts";
import { percent } from "../frame/chart-motion.ts";
import { ChartLayer, rememberAxes } from "./chart-layer.ts";

export interface ChartCursorProps extends WithModifier {}

/** Marks the category under the pointer: a band behind bars, and a line for everything else. */
export const ChartCursor = ({ modifier }: ChartCursorProps): void => {
  ChartLayer({}, () => CursorMark({ modifier }));
};
const CursorMark = ({ modifier }: ChartCursorProps): void => {
  const { state, model } = LocalChart.current;
  const { x: { scale }, isHorizontal } = rememberAxes();
  const { active } = state;
  if (!active || active.index === null) return;
  const place = model.placeOf({ series: null, index: active.index });
  if (!place) return;
  const at = isHorizontal ? place.y : place.x;
  const [across, thick, along, long] = isHorizontal ? ["y", "height", "x", "width"] : ["x", "width", "y", "height"];
  if (scale.bandwidth) Element("rect", { modifier, attrs: { "data-k-band": "", [across]: percent(at - scale.bandwidth / 2), [thick]: percent(scale.bandwidth), [along]: "0%", [long]: "100%" } });
  else Element("line", { modifier, attrs: { "data-k-rule": "", x1: percent(at), x2: percent(at), y1: "0%", y2: "100%" } });
};
