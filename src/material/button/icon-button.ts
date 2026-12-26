import { Modifier, touchTarget, type Content, type ModifierChain } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { emitPressable, type PressableProps, type WithRipple } from "../press/pressable.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { Colors, createTransition, dense } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf, tintOf } from "../theme/tones.ts";
import type { ButtonSize } from "./button.ts";
import { withSpinner } from "./loading.ts";

export interface IconButtonDefaults extends Look<"container" | "content" | "border", "loadingIndicator">, WithRipple {
  /** Room around the icon: 5, 8, or 12px. The icon has its own size, so give a small button `SvgIcon(icon, { fontSize: "small" })`. Default: "medium" */
  size?: ButtonSize;
  /** Default: "default", a quiet gray */
  color?: "default" | "inherit" | ColorName;
  /** Moves it out by its own room, so that its icon lines up with the edge of what it is in. */
  edge?: "start" | "end";
}
declare module "../look/customize.ts" {
  interface MaterialComponents { iconButton: IconButtonDefaults }
}
export interface IconButtonProps extends Omit<PressableProps, "contentDescription">, IconButtonDefaults {
  /** Required, because icons have no text. */
  contentDescription: string;
}

const ROOM = { small: 5, medium: 8, large: 12 };
const lookOf = (p: IconButtonDefaults): ModifierChain => {
  const { size = "medium", color = "default", edge, colors = {} } = p;
  const usual = color === "default" ? Colors.actionActive : color === "inherit" ? "inherit" : colorRole(color).text;
  const { container = "transparent", content = colors.container ? contrastTextOn(colors.container) : usual } = colors;
  const over = colors.container ? darkToneOf(colors.container) : colors.content || (color !== "default" && color !== "inherit") ? tintOf(content, "hover") : Colors.actionHover;
  let m = Modifier.css({ "flex-shrink": "0", "text-align": "center", "font-size": size === "small" ? "1.125rem" : size === "large" ? "1.75rem" : "1.5rem" })
    .css({ "background-color": container, "border-radius": "50%", padding: dense(ROOM[size]) }).color(content)
    .transition(createTransition("background-color", { duration: "shortest" }))
    .hover((at) => at.css({ "background-color": over }))
    .disabled((at) => at.color(Colors.actionDisabled).css({ "background-color": colors.container ? Colors.actionDisabledBackground : "transparent" }));
  if (edge) m = m.css({ [`margin-inline-${edge}`]: size === "small" ? "-3px" : "-12px" });
  if (colors.border) m = m.border(1, colors.border);
  return m.overrideWith(lookModifier(p));
};

/** A round button with only an icon: `IconButton({ contentDescription: "Delete", onClick: remove }, () => SvgIcon(DELETE))`. */
export const IconButton = (props: IconButtonProps, content: Content): void => {
  const p: IconButtonProps = { ...props, ...lookFor("iconButton", props) };
  emitPressable(p, lookOf(p).then(touchTarget()), withSpinner(p, content, { spinner: p.parts?.loadingIndicator }), { centered: true });
};
