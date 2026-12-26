import {
  BasicRangeSlider, BasicSlider, Element, Modifier, rememberId, widgetCss, type ModifierChain, type SliderRange, type WithModifier,
} from "../../framework.ts";
import { messageOf, onlyGiven, type ControlMessage } from "../form/control-message.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { controlModifier } from "../form/form-css.ts";
import { FormHelperText } from "../form/form-helper-text.ts";
import { FormLabel } from "../form/form-label.ts";
import { lookFor } from "../look/customize.ts";
import type { ColorName } from "../theme/color-roles.ts";
import { sliderPlace, sliderSlots, type SliderFace, type SliderLook } from "./slider-parts.ts";

/** `shape` belongs to the thumb, and `textStyle` to the label above. */
export interface SliderDefaults extends SliderLook {
  /** Default: "medium" */
  size?: "small" | "medium";
  /** Default: "primary" */
  color?: ColorName;
  /** When the sign with the value shows: never, while people are on the thumb, or always. Default: "off" */
  valueLabelDisplay?: "off" | "auto" | "on";
  /** "inverted" shows what is not chosen, and false only the rail. Default: "normal" */
  track?: "normal" | "inverted" | false;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { slider: SliderDefaults }
}
export interface SliderMarkOption {
  value: number;
  label?: string;
}
/** What sliders with one value and with two have in common. */
export interface SliderOptions extends WithModifier, SliderDefaults, ControlMessage {
  /** Its name, above it. */
  label?: string;
  /** The name for screen readers when no `label` is seen. */
  contentDescription?: string;
  /** The start of the scale. Default: 0 */
  min?: number;
  /** The end of the scale. Default: 100 */
  max?: number;
  /** Default: 1 */
  step?: number;
  /** A dot at every step, as long as there are no more than 50, or dots at these values, with words. */
  marks?: boolean | readonly (number | SliderMarkOption)[];
  /** "vertical" goes up, and is as high as what it is in, or as `modifier` says. Default: "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** The value in words, on its sign and for screen readers, e.g. (value) => `${value} °C`. */
  valueText?: (value: number) => string;
  /** false switches it off. Default: true */
  enabled?: boolean;
  /** Forms send the value under this name, and two values as two entries. */
  name?: string;
}
export interface OneValueSliderProps extends SliderOptions {
  /** Where the thumb is. With `{ start, end }` there are two of them. */
  value: number;
  /** Called at every step while people drag. */
  onValueChange: (value: number) => void;
  /** Once, when people let go or use a key. For work that is too heavy to do while dragging. */
  onValueChangeFinished?: (value: number) => void;
}
export interface TwoValuesSliderProps extends SliderOptions {
  /** Two values: a part of the scale, `{ start: 20, end: 40 }`. */
  value: SliderRange;
  onValueChange: (value: SliderRange) => void;
  onValueChangeFinished?: (value: SliderRange) => void;
  /** With two values: names of the two thumbs for screen readers, e.g. "Lowest price" and "Highest price". */
  startLabel: string;
  /** See `startLabel`. */
  endLabel: string;
  /** With two values: they never come closer than this. */
  minDistance?: number;
}
export type SliderProps = OneValueSliderProps | TwoValuesSliderProps;

const useRoomCss = widgetCss("material-slider-room", [
  "[data-m-control]{--m-slider-room:26px}@media (pointer:coarse){[data-m-control]{--m-slider-room:40px}}",
]);

const isRange = (p: SliderProps): p is TwoValuesSliderProps => typeof p.value === "object";

interface Slider {
  (p: OneValueSliderProps): void;
  (p: TwoValuesSliderProps): void;
}
/**
 * A value on a scale, or two of them:
 *
 *   Slider({ label: "Volume", value, onValueChange, valueLabelDisplay: "auto" });
 *   Slider({ label: "Price", value: { start: 20, end: 40 }, onValueChange, startLabel: "Lowest price", endLabel: "Highest price" });
 */
export const Slider: Slider = (props: SliderProps): void => {
  useRoomCss();
  const p = { ...props, ...lookFor("slider", props) } as SliderProps;
  const { label, min = 0, max = 100, step = 1, marks, orientation = "horizontal", valueText = String, colors = {}, parts = {} } = p;
  const enabled = isEnabledHere(p.enabled);
  const isVertical = orientation === "vertical";
  const [messageId, labelId] = [rememberId("message"), rememberId("label")];
  const message = messageOf(p);
  const isInvalid = Boolean(p.error);

  const own = Array.isArray(marks) ? (marks as readonly (number | SliderMarkOption)[]).map((mark) => (typeof mark === "number" ? { value: mark } : mark)) : undefined;
  const markLabels = new Map(own?.flatMap(({ value, label: text }) => (text === undefined ? [] : [[value, text] as const])));
  const face: SliderFace = {
    ...p, color: p.color ?? "primary", size: p.size ?? "medium", track: p.track ?? "normal", valueLabelDisplay: p.valueLabelDisplay ?? "off", isVertical, enabled, valueText, markLabels,
  };
  const slots = sliderSlots(face, own?.map(({ value }) => value), Boolean(marks));
  const place = sliderPlace(face, markLabels.size > 0, Boolean(label)).overrideWith(parts.slider);
  const shared = { ...slots, min, max, step, orientation, enabled, valueText };
  const aria = Modifier.attrs({ "aria-invalid": isInvalid ? "true" : undefined, "aria-describedby": message ? messageId : undefined });

  const control = (modifier: ModifierChain) => {
    if (isRange(p)) {
      const { value, onValueChange, onValueChangeFinished, startLabel, endLabel, minDistance, name } = p;
      BasicRangeSlider({ ...shared, value, onValueChange, onValueChangeFinished, startLabel, endLabel, minDistance, startName: name, endName: name, label: p.contentDescription ?? label, modifier: modifier.then(aria) });
    } else {
      const { value, onValueChange, onValueChangeFinished, name } = p;
      BasicSlider({ ...shared, value, onValueChange, onValueChangeFinished, name, contentDescription: p.contentDescription, modifier, inputModifier: aria.attrs({ "aria-labelledby": label && !p.contentDescription ? labelId : undefined }) });
    }
  };
  Element("div", {
    modifier: controlModifier({ isInvalid, isEnabled: enabled, color: p.color, colors: { error: colors.error } })
      .css(isVertical ? { display: "inline-flex", "flex-direction": "column", "align-items": "center", height: "100%" } : { width: "100%" }).overrideWith(p.modifier),
  }, () => {
    if (label) {
      FormLabel(label, {
        as: "span", field: { id: null, labelId, messageId: null }, invalid: isInvalid, enabled, textStyle: p.textStyle, colors: onlyGiven({ content: colors.label, error: colors.error }),
        modifier: Modifier.css({ display: "block" }).overrideWith(parts.label),
      });
    }
    control(isVertical ? place.css({ height: "auto", flex: "1 1 0", "min-height": "0" }) : place);
    FormHelperText(message, {
      field: { id: null, labelId: null, messageId }, invalid: isInvalid, enabled, animationSpec: p.animationSpec, modifier: parts.helperText, colors: onlyGiven({ content: colors.helperText, error: colors.error }),
    });
  });
};
