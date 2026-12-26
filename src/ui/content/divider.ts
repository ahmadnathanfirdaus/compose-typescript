import { emit, Modifier, px, type Size, type WithModifier } from "../../framework.ts";
import { Colors } from "../theme/theme.ts";

export interface DividerProps extends WithModifier {
  color?: string;
  thickness?: Size;
}
/** A line as wide as the Column it is in. */
export const Divider = (p: DividerProps = {}): void => {
  emit("hr", Modifier
    .css({ border: "0", "align-self": "stretch", "flex-shrink": "0" })
    .height(px(p.thickness ?? 1))
    .background(p.color ?? Colors.outline)
    .then(p.modifier)
    .toProps());
};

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
