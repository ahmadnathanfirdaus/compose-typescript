import { BasicSlider, Alignment, Arrangement, Modifier, Column, type Size } from "../../framework.ts";
import { Colors, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import type { SliderProps } from "./choice.ts";

export interface VerticalSliderProps extends SliderProps {
  height?: Size;
  /** For places without room for text. Screen readers still hear both. */
  hideLabel?: boolean;
}
/** A slider that goes up, e.g. for volume. The browser draws it and handles touch and the keyboard. */
export const VerticalSlider = (p: VerticalSliderProps): void => {
  const valueText = p.valueText ?? String(p.value);
  Column({ as: "label", modifier: Modifier.css({ width: "fit-content" }).then(p.modifier), horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(6) }, () => {
    if (!p.hideLabel) Text(valueText, { style: Typography.label, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }) });
    BasicSlider({
      value: p.value, onValueChange: p.onValueChange, min: p.min, max: p.max, step: p.step, enabled: p.enabled, orientation: "vertical",
      contentDescription: p.label, valueText: () => valueText,
      modifier: Modifier.width(44).height(p.height ?? 160).margin(0)
        .css({ "accent-color": Colors.primary, cursor: "pointer", "touch-action": "none" }),
    });
    if (!p.hideLabel) Text(p.label, { style: Typography.label });
  });
};
