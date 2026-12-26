import { emit, Modifier, px, type ModifierChain, type Size, type WithModifier } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";

export interface DividerLook extends Pick<Look<"border">, "colors"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks {
    /** Divider, HorizontalDivider, and VerticalDivider. */
    divider: DividerLook;
  }
}
export interface DividerProps extends WithModifier, DividerLook {
  /** The same as `colors.border`. */
  color?: string;
  thickness?: Size;
}
const line = (p: DividerProps, extra: ModifierChain): void => {
  const color = lookFor("divider", p).colors?.border ?? p.color ?? Colors.outline;
  emit("hr", Modifier.css({ border: "0", "align-self": "stretch", "flex-shrink": "0" }).background(color).then(forcedShape("rest")).then(extra).overrideWith(p.modifier).toProps());
};
const thick = (p: DividerProps): string => px(p.thickness ?? 1);

/** A line as wide as the Column it is in. */
export const Divider = (p: DividerProps = {}): void => line(p, Modifier.height(thick(p)).margin({ horizontal: 0 }));

/** A line between rows, without space around it. */
export const HorizontalDivider = (p: DividerProps = {}): void => line(p, Modifier.height(thick(p)).margin(0));

/** A line between things next to each other. As tall as the Row it is in. */
export const VerticalDivider = (p: DividerProps = {}): void =>
  line(p, Modifier.width(thick(p)).height("auto").margin(0).attr("aria-orientation", "vertical"));
