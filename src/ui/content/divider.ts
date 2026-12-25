import { emit } from "../../runtime/composer.ts";
import { Modifier, px, type Size } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import type { WithModifier } from "../element.ts";
import { Divider } from "../layout/box.ts";

export interface DividerProps extends WithModifier {
  color?: string;
  thickness?: Size;
}
/** A line between rows, without space around it. */
export const HorizontalDivider = (p: DividerProps = {}): void =>
  Divider({ ...p, modifier: Modifier.margin(0).then(p.modifier) });

/** A line between things next to each other. As tall as the Row it is in. */
export const VerticalDivider = (p: DividerProps = {}): void => {
  emit("hr", Modifier
    .css({ border: "0", "align-self": "stretch", height: "auto", "flex-shrink": "0" }).margin(0)
    .width(px(p.thickness ?? 1)).background(p.color ?? Colors.outline)
    .attr("aria-orientation", "vertical")
    .then(p.modifier).toProps());
};
