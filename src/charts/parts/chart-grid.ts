import { key } from "../../runtime/composer.ts";
import { Element } from "../../foundation/element.ts";
import { Modifier } from "../../style/modifier.ts";
import { modifierFor, type ChartPartModifier } from "../data/chart-model.ts";
import { LocalChart } from "../frame/chart-context.ts";
import { percent } from "../frame/chart-motion.ts";
import { planLabels } from "./axis-labels.ts";
import { ChartLayer, rememberAxes } from "./chart-layer.ts";
import { movesWithAxis, tickKeys } from "./moved-ticks.ts";

export interface ChartGridLine {
  /** Whether it marks a value or a category. */
  axis: "x" | "y";
  value: unknown;
  /** The line that bars stand on. */
  isZero: boolean;
}
export interface ChartGridProps {
  /** Which axis the lines belong to. The default is "y", the values. */
  lines?: "x" | "y" | "both";
  modifier?: ChartPartModifier<ChartGridLine>;
}
/** Lines behind the shapes, one for each label of an axis. */
export const ChartGrid = ({ lines = "y", modifier }: ChartGridProps): void => {
  const scope = LocalChart.current;
  const { x, y, isHorizontal } = rememberAxes();
  ChartLayer({}, () => {
    for (const axis of ["x", "y"] as const) {
      if (lines !== axis && lines !== "both") continue;
      const placed = axis === "x" ? x : y;
      const { ticks } = placed;
      const keys = tickKeys(ticks);
      const isUpright = (axis === "x") !== isHorizontal;
      const from = isUpright ? planLabels(ticks, false).from : [];
      ticks.forEach(({ value, position, isZero = false }, i) => key(`${axis} ${keys[i]}`, () => {
        const placeOf = (now: number) => percent(isUpright || axis === "x" ? now : 1 - now);
        const at = placeOf(position);
        const moved = movesWithAxis(scope, placed, value, position, (element, now) => { for (const end of isUpright ? ["x1", "x2"] : ["y1", "y2"]) element.setAttribute(end, placeOf(now)); });
        const place = isUpright ? { x1: at, x2: at, y1: "0%", y2: "100%" } : { x1: "0%", x2: "100%", y1: at, y2: at };
        Element("line", { modifier: Modifier.then(modifierFor(modifier, { axis, value, isZero })).then(moved), attrs: { "data-k-rule": "", "data-k-from": from[i], ...place } });
      }));
    }
  });
};
