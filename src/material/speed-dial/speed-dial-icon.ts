import { compositionLocalOf, Element, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { PLUS } from "../form/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { createTransition } from "../theme/theme.ts";

/** What the dial says to what is in it. */
export interface DialState {
  open: boolean;
  tooltipPlacement: "start" | "end" | "top" | "bottom";
}
export const LocalSpeedDial = compositionLocalOf<DialState>(() => ({ open: false, tooltipPlacement: "start" }));

export interface SpeedDialIconProps extends WithModifier {
  /** Default: a plus */
  icon?: Content;
  /** Takes its place while the dial is open. Without it, the icon turns by 45 degrees, which makes a cross out of the plus. */
  openIcon?: Content;
}
/** The icon of a SpeedDial, which turns while it is open. */
export const SpeedDialIcon = ({ icon = () => SvgIcon(PLUS), openIcon, modifier }: SpeedDialIconProps = {}): void => {
  const { open } = LocalSpeedDial.current;
  const half = Modifier.css({ display: "inline-flex" }).transition(createTransition(["rotate", "opacity"], { duration: "short" }));
  Element("span", { modifier: Modifier.css({ display: "inline-flex", position: "relative", height: "24px" }).overrideWith(modifier), attrs: { "aria-hidden": "true" } }, () => {
    if (openIcon) Element("span", { modifier: half.css({ position: "absolute", inset: "0", opacity: open ? "1" : "0", rotate: open ? "0deg" : "-45deg" }) }, openIcon);
    Element("span", { modifier: half.css({ opacity: openIcon && open ? "0" : "1", rotate: open ? "45deg" : "0deg" }) }, icon);
  });
};
