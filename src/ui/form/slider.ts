import { BasicSlider, Alignment, Arrangement, Column, Modifier, type Size, type WithModifier } from "../../framework.ts";
import { lookFor } from "../look/customize.ts";
import { WithMessage, type ControlMessage } from "./control-message.ts";
import { SliderHead, sliderPlace, sliderSlots, SliderText, sliderThumb, type SliderLook, type SliderMarks } from "./slider-parts.ts";

declare module "../look/customize.ts" {
  interface ComponentLooks { slider: SliderLook }
}

export interface SliderProps extends WithModifier, SliderLook, SliderMarks, ControlMessage {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
  /** Once, when the person lets go or uses a key. For work that is too heavy to do while dragging. */
  onValueChangeFinished?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** The value shown and read aloud, e.g. "40 mm/h". */
  valueText?: string;
  enabled?: boolean;
  /** Forms send the value under this name. */
  name?: string;
}

const control = (p: SliderProps, valueText: string) => {
  const { value, onValueChange, onValueChangeFinished, min, max, step, enabled, name } = p;
  return { value, onValueChange, onValueChangeFinished, min, max, step, enabled, name, contentDescription: p.label, valueText: () => valueText };
};

/** A rough value on a scale. */
export const Slider = (props: SliderProps): void => {
  const p = { ...props, ...lookFor("slider", props) };
  const { enabled = true, valueText = String(p.value) } = p;
  WithMessage(p, (own) => Column({ as: "label", modifier: Modifier.fillMaxWidth().alpha(enabled ? 1 : 0.5).overrideWith(own.modifier) }, () => {
    SliderHead(p, valueText);
    BasicSlider({ ...control(p, valueText), ...sliderSlots(p), modifier: sliderPlace(enabled).fillMaxWidth(), inputModifier: own.input, thumb: ({ isDragging }) => sliderThumb(p, isDragging) });
  }));
};

export interface VerticalSliderProps extends SliderProps {
  height?: Size;
  /** For places without room for text. Screen readers still hear both. */
  hideLabel?: boolean;
}
/** A slider that goes up, e.g. for volume. It has the look of a Slider. */
export const VerticalSlider = (props: VerticalSliderProps): void => {
  const p = { ...props, ...lookFor("slider", props) };
  const { enabled = true, valueText = String(p.value) } = p;
  WithMessage(p, (own) => Column({
    as: "label", modifier: Modifier.css({ width: "fit-content" }).alpha(enabled ? 1 : 0.5).overrideWith(own.modifier),
    horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(6),
  }, () => {
    if (!p.hideLabel) SliderText(valueText, p, true);
    BasicSlider({
      ...control(p, valueText), ...sliderSlots(p, true), orientation: "vertical", modifier: sliderPlace(enabled, true).height(p.height ?? 160), inputModifier: own.input,
      thumb: ({ isDragging }) => sliderThumb(p, isDragging, true),
    });
    if (!p.hideLabel) SliderText(p.label, p);
  }));
};
