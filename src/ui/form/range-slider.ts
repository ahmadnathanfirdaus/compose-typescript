import { BasicRangeSlider, Column, Element, Modifier, type SliderRange as Range, type WithModifier } from "../../framework.ts";
import { lookFor } from "../look/customize.ts";
import { Colors, Shapes, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import { SliderHead, sliderPlace, sliderSlots, sliderThumb, type SliderLook, type SliderMarks } from "./slider-parts.ts";

declare module "../look/customize.ts" {
  interface ComponentLooks { rangeSlider: SliderLook }
}

export interface RangeSliderProps extends WithModifier, SliderLook, SliderMarks {
  label: string;
  value: Range;
  onValueChange: (value: Range) => void;
  /** Once, when the person lets go or uses a key. For work that is too heavy to do while dragging. */
  onValueChangeFinished?: (value: Range) => void;
  /** The two ends never come closer than this. */
  minDistance?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Names of the two handles, e.g. "Lowest price" and "Highest price". */
  startLabel: string;
  endLabel: string;
  /** A value in words, shown and read aloud, e.g. "Rp 100.000". */
  valueText?: (value: number) => string;
  enabled?: boolean;
  /** Forms send the two values under these names. */
  startName?: string;
  endName?: string;
}

const bubble = Modifier.position("absolute").css({ bottom: "calc(100% + 6px)", left: "50%", translate: "-50% 0", "white-space": "nowrap" })
  .background(Colors.inverseSurface).color(Colors.onInverseSurface).borderRadius(Shapes.extraSmall).padding({ horizontal: 8, vertical: 3 });

/** Chooses a part of a scale, e.g. a price from and to. Every handle works with the arrow keys, Page Up and Down, Home, and End. */
export const RangeSlider = (props: RangeSliderProps): void => {
  const p = { ...props, ...lookFor("rangeSlider", props) };
  const { value, enabled = true, valueText = String } = p;
  Column({ modifier: Modifier.fillMaxWidth().alpha(enabled ? 1 : 0.5).overrideWith(p.modifier) }, () => {
    // Every handle says its own value.
    SliderHead(p, `${valueText(value.start)} – ${valueText(value.end)}`, Modifier.attr("aria-hidden", "true"));
    BasicRangeSlider({
      value, onValueChange: p.onValueChange, onValueChangeFinished: p.onValueChangeFinished, minDistance: p.minDistance, min: p.min, max: p.max, step: p.step,
      label: p.label, startLabel: p.startLabel, endLabel: p.endLabel, startName: p.startName, endName: p.endName, valueText, enabled,
      ...sliderSlots(p), modifier: sliderPlace(enabled, false, true).fillMaxWidth(),
      thumb: ({ isDragging, value: now }) => sliderThumb(p, isDragging, false, () => {
        if (isDragging) Element("span", { modifier: bubble }, () => Text(valueText(now), { style: Typography.labelSmall }));
      }),
    });
  });
};
