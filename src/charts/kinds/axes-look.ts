import type { Content } from "../../runtime/composer.ts";
import { key } from "../../runtime/composer.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { AxesModel } from "../data/axes-model.ts";
import type { ChartXAxis, ChartYAxis } from "../data/cartesian-model.ts";
import type { ChartPartModifier } from "../data/chart-model.ts";
import type { ChartProps } from "../frame/chart-context.ts";
import { roomBeyond } from "../parts/axis-labels.ts";
import { axisAt, ChartAxis, ChartAxisLine } from "../parts/chart-axis.ts";
import { ChartCursor } from "../parts/chart-cursor.ts";
import { ChartGrid, type ChartGridLine } from "../parts/chart-grid.ts";
import { ChartReference, type ChartReferenceProps } from "../parts/chart-reference.ts";

/** What charts with two axes have in common. */
export interface AxesProps<T> extends ChartProps<T> {
  /** The axis of the categories: its title, its scale, where it begins and ends, and how its labels are written. */
  xAxis?: ChartXAxis;
  /** The axis of the values: its title, its scale, where it begins and ends, and how its numbers are written. */
  yAxis?: ChartYAxis;
  /** Which lines are behind the shapes. The default is "y", the values. */
  grid?: "x" | "y" | "both" | "none";
  /** Marks the category under the pointer. On by default, but not for a scatter chart, where every point has a place of its own. */
  hasCursor?: boolean;
  /** Lines and areas to compare with, such as a goal. */
  references?: readonly ChartReferenceProps[];

  gridModifier?: ChartPartModifier<ChartGridLine>;
  /** For the labels of all axes. The size of the text belongs here, because it decides how many labels fit. */
  axisModifier?: ModifierChain;
  axisTitleModifier?: ModifierChain;
  /** For the lines of the axes at the edge of the shapes. Without it there are none. */
  axisLineModifier?: ModifierChain;
  /** How long the small lines next to the labels are, in px. They belong to `axisLineModifier`. By default there are none. */
  tickSize?: number;
  cursorModifier?: ModifierChain;
  /** For lines and areas in `references`, before what they say themselves. */
  referenceModifier?: ModifierChain;
  referenceLabelModifier?: ModifierChain;
}

const SIDES = ["start", "bottom", "end"] as const;

/** Internal: the shapes with what is behind and in front of them. */
export const withAxesLayers = <T>(p: AxesProps<T>, shapes: Content): Content => () => {
  if (p.grid !== "none") ChartGrid({ lines: p.grid, modifier: p.gridModifier });
  if (p.hasCursor !== false) ChartCursor({ modifier: p.cursorModifier });
  References(p, true);
  shapes();
  const { axisLineModifier, tickSize } = p;
  if (axisLineModifier) for (const side of SIDES) key(side, () => ChartAxisLine({ side, tickSize, modifier: axisLineModifier }));
  References(p, false);
};
/** Areas lie behind the shapes, and lines in front of them, or bars would hide the goal they have reached. */
const References = <T>({ references = [], referenceModifier, referenceLabelModifier }: AxesProps<T>, areas: boolean): void => {
  references.forEach((reference, i) => {
    if ((typeof (reference.y ?? reference.x) === "object") !== areas) return;
    key(i, () => ChartReference({
      ...reference, modifier: referenceModifier?.then(reference.modifier) ?? reference.modifier, labelModifier: referenceLabelModifier?.then(reference.labelModifier) ?? reference.labelModifier,
    }));
  });
};
export const drawAxes = <T>(p: AxesProps<T>): Content => () => {
  const modifier = p.tickSize ? Modifier.style({ "--k-tick": `${p.tickSize}px` }).then(p.axisModifier) : p.axisModifier;
  for (const side of SIDES) key(side, () => ChartAxis({ side, modifier, titleModifier: p.axisTitleModifier }));
};

/** Room for half of the last label, unless there is an axis next to it. */
export const endRoomOf = (model: AxesModel): number => {
  const bottom = axisAt(model, "bottom")!;
  const next = axisAt(model, "end");
  return bottom.options.isVisible === false || (next && next.options.isVisible !== false) ? 0 : roomBeyond(bottom.ticks, "end");
};
/** About one label every 50px. The height is only known when it is a number. */
export const valueTicksFor = (height: unknown, isHorizontal = false): number => (isHorizontal ? 6 : Math.min(8, Math.max(2, Math.round((typeof height === "number" ? height : 240) / 50))));
