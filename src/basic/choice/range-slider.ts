import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import type { WithModifier } from "../../foundation/element.ts";
import { SliderDrag, type DragTarget } from "./slider-drag.ts";
import { SliderLayout, thumbSizeOf, type SliderOrientation, type SliderSlots, type SliderThumb } from "./slider-layout.ts";
import { moveEnd, nearestEnd, type Range, type Scale } from "./slider-math.ts";

export type SliderEnd = "start" | "end";
export const ENDS: readonly SliderEnd[] = ["start", "end"];

/** What a slider with two ends does, whatever it looks like. */
export interface RangeBehavior {
  value: Range;
  onValueChange: (value: Range) => void;
  /** Once, when the person lets go or uses a key. For work that is too heavy to do while dragging. */
  onValueChangeFinished?: (value: Range) => void;
  /** The two ends never come closer than this. */
  minDistance?: number;
}
interface RangeControl {
  drag: SliderDrag;
  /** Moves one end, as far as the other one allows. */
  set: (end: SliderEnd, value: number) => void;
}
/** Internal: dragging and moving the ends of a range. */
export const rememberRangeControl = (p: RangeBehavior, look: Pick<DragTarget, "scale" | "enabled" | "vertical" | "thumbSize">): RangeControl => {
  const set = (end: SliderEnd, to: number) => {
    const { value } = p;
    const next = moveEnd(value, end, to, look.scale, p.minDistance ?? 0);
    if (next.start !== value.start || next.end !== value.end) p.onValueChange(next);
  };
  const target = rememberUpdatedState<DragTarget>({
    ...look,
    handleAt: (at) => {
      const end = nearestEnd(p.value, at);
      return end && ENDS.indexOf(end);
    },
    move: (handle, to) => set(ENDS[handle], to),
    finish: () => p.onValueChangeFinished?.(p.value),
    restore: () => p.onValueChange(p.value),
  });
  const drag = remember(() => new SliderDrag(target));
  return { drag, set };
};

export interface RangeThumb extends SliderThumb {
  end: SliderEnd;
}
export interface BasicRangeSliderProps extends WithModifier, RangeBehavior, SliderSlots<RangeThumb> {
  min?: number;
  max?: number;
  step?: number;
  /** What is being chosen, e.g. "Price". */
  label?: string;
  /** Names of the two handles, e.g. "Lowest price" and "Highest price". */
  startLabel: string;
  endLabel: string;
  /** A value in words, read aloud, e.g. "Rp 100.000". */
  valueText?: (value: number) => string;
  orientation?: SliderOrientation;
  enabled?: boolean;
  /** Forms send the two values under these names. */
  startName?: string;
  endName?: string;
}
/** A part of a scale, e.g. a price from and to. Browsers have nothing for it, so `track`, `fill`, and `thumb` have to be drawn. */
export const BasicRangeSlider = (p: BasicRangeSliderProps): void => {
  const { value, min = 0, max = 100, step = 1, enabled = true, orientation = "horizontal", thumb } = p;
  const scale: Scale = { min, max, step };
  const { drag, set } = rememberRangeControl(p, { scale, enabled, vertical: orientation === "vertical", thumbSize: thumbSizeOf(p) });
  SliderLayout({
    ...p, scale, enabled, orientation, drag, range: value, isRange: true,
    thumb: thumb && ((state) => thumb({ ...state, end: ENDS[state.handle] })),
    modifier: Modifier.semantics({ role: "group", label: p.label }).then(p.modifier),
    inputs: ENDS.map((end) => ({
      value: value[end], onInput: (to: number) => set(end, to), onChange: () => drag.finish(),
      attrs: {
        name: end === "start" ? p.startName : p.endName, "aria-label": end === "start" ? p.startLabel : p.endLabel,
        "aria-valuetext": p.valueText?.(value[end]), "aria-orientation": orientation === "vertical" ? "vertical" : undefined,
      },
    })),
  });
};
