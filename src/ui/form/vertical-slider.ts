import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { Modifier, type Size } from "../../style/modifier.ts";
import { Colors, Typography } from "../../style/theme.ts";
import { Element } from "../element.ts";
import { Column } from "../layout/flex.ts";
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
    Element("input", {
      modifier: Modifier.width(44).height(p.height ?? 160).margin(0)
        // Written from top to bottom and from right to left, the start is at the bottom.
        .css({ "writing-mode": "vertical-lr", direction: "rtl", "accent-color": Colors.primary, cursor: "pointer", "touch-action": "none" }),
      attrs: {
        type: "range", min: p.min ?? 0, max: p.max ?? 100, step: p.step ?? 1, disabled: p.enabled === false,
        "aria-label": p.label, "aria-valuetext": valueText, "aria-orientation": "vertical",
      },
      value: String(p.value),
      on: { input: (e) => p.onValueChange(Number(e.currentTarget.value)) },
    });
    if (!p.hideLabel) Text(p.label, { style: Typography.label });
  });
};
