import type { AxesModel } from "../data/axes-model.ts";
import { isOnAxis, type ChartTickLabel, type PlacedAxis } from "../data/cartesian-model.ts";
import type { ModifierChain } from "../../style/modifier.ts";
import type { ChartScope } from "../frame/chart-context.ts";
import { moves } from "../frame/chart-motion.ts";

/** A name for every value of an axis, so a label stays the same one when others come and go. Categories can have the same name twice. */
export const tickKeys = (ticks: readonly ChartTickLabel[]): string[] => {
  const seen = new Map<unknown, number>();
  return ticks.map(({ value }) => {
    const count = seen.get(value) ?? 0;
    seen.set(value, count + 1);
    return `${typeof value} ${value} ${count}`;
  });
};

/** Which of the three axes it is. */
const nameOf = (model: AxesModel, axis: PlacedAxis): "x" | "y" | "end" => (axis === model.x ? "x" : axis === model.y ? "y" : "end");

/** Moves a label or a line with the shapes. A value that was not there comes from where it would have been on the axis of before. */
export const movesWithAxis = ({ motion, model }: ChartScope, axis: PlacedAxis, value: unknown, position: number, write: (element: SVGElement, position: number) => void): ModifierChain => {
  const before = motion.axes?.[nameOf(model as unknown as AxesModel, axis)];
  // Two different kinds of axes have nothing to do with each other.
  const start = before && before.scale.kind === axis.scale.kind ? before.scale.positionOf(value) : NaN;
  const place = (element: SVGElement, [now]: readonly number[]) => {
    write(element, now);
    // One that comes from far away would cross the legend on its way.
    element.style.visibility = isOnAxis(now) ? "" : "hidden";
  };
  return moves(String(position), { motion, to: [position], start: Number.isFinite(start) ? [start] : undefined, write: place });
};
