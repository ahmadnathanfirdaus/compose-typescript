import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { WithModifier } from "../../foundation/element.ts";
import { SliderDrag, type DragTarget } from "./slider-drag.ts";
import { isDrawn, RangeInput, SliderLayout, thumbSizeOf, upright, type SliderInput, type SliderOrientation, type SliderSlots } from "./slider-layout.ts";
import { snapToStep } from "./slider-math.ts";

export interface BasicSliderProps extends WithModifier, SliderSlots {
  value: number;
  onValueChange: (value: number) => void;
  /** Once, when the person lets go or uses a key. For work that is too heavy to do while dragging. */
  onValueChangeFinished?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** "vertical" goes up, in every language. Its height is 10rem unless `modifier` says otherwise. */
  orientation?: SliderOrientation;
  /** Name for screen readers. A <label> around the slider names it as well. */
  contentDescription?: string;
  /** The value in words, read aloud, e.g. "40 mm/h". */
  valueText?: (value: number) => string;
  enabled?: boolean;
  /** Forms send the value under this name. */
  name?: string;
  /** For the native input when parts are drawn. */
  inputModifier?: ModifierChain;
}
/**
 * One value on a scale: the slider of the browser, or the parts you give it.
 *
 *   BasicSlider({ value, onValueChange, track: () => Line("gray"), fill: () => Line("tomato"), thumb: () => Knob() });
 */
export const BasicSlider = (p: BasicSliderProps): void => {
  const { value, min = 0, max = 100, step = 1, enabled = true, orientation = "horizontal" } = p;
  const vertical = orientation === "vertical";
  const input: SliderInput = {
    value, onInput: p.onValueChange, modifier: p.inputModifier,
    attrs: { name: p.name, "aria-label": p.contentDescription, "aria-valuetext": p.valueText?.(value), "aria-orientation": vertical ? "vertical" : undefined },
  };
  if (isDrawn(p)) return DrawnSlider(p, input);
  RangeInput({
    ...input, onChange: p.onValueChangeFinished,
    modifier: (vertical ? upright : Modifier).then(p.modifier).then(p.inputModifier),
  }, { min, max, step }, enabled);
};

const DrawnSlider = (p: BasicSliderProps, input: SliderInput): void => {
  const { value, min = 0, max = 100, step = 1, enabled = true, orientation = "horizontal" } = p;
  const scale = { min, max, step };
  const target = rememberUpdatedState<DragTarget>({
    scale, enabled, vertical: orientation === "vertical", thumbSize: thumbSizeOf(p),
    handleAt: () => 0,
    move: (_, to) => {
      const next = snapToStep(to, scale);
      if (next !== value) p.onValueChange(next);
    },
    finish: () => p.onValueChangeFinished?.(value),
    restore: () => p.onValueChange(value),
  });
  const drag = remember(() => new SliderDrag(target));
  SliderLayout({
    ...p, scale, enabled, orientation, drag, range: { start: min, end: value }, isRange: false, modifier: p.modifier ?? Modifier,
    inputs: [{ ...input, onChange: () => drag.finish() }],
  });
};
