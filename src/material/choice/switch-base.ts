import { Element, Modifier, type Content, type ModifierChain } from "../../framework.ts";
import { ICON_SIZE } from "../icon/svg-icon.ts";
import { lookModifier, type Look } from "../look/customize.ts";
import { ripple } from "../press/ripple.ts";
import { colorRole } from "../theme/color-roles.ts";
import { Colors, createTransition } from "../theme/theme.ts";
import { tintOf } from "../theme/tones.ts";
import type { ChoiceColors, ChoiceDefaults, ChoiceParts, OwnModifiers } from "./choice-frame.ts";

/** Lies over what is drawn, see-through, so its focus ring goes around all of it, and the browser shows its message in the right place. */
export const COVER = Modifier.position("absolute").css({
  inset: "0", width: "100%", height: "100%", margin: "0", padding: "0", border: "0", appearance: "none", "-webkit-appearance": "none", "border-radius": "inherit", "background-color": "transparent",
  cursor: "inherit", "z-index": "1",
});

/** The color while it is on, and the tint below the pointer. */
export const choiceColors = ({ color = "primary", colors = {} }: Pick<ChoiceDefaults, "color"> & Look<ChoiceColors>): { on: string | undefined; over: string } => {
  const on = colors.checked ?? (color === "default" ? undefined : colorRole(color).text);
  return { on, over: on ? tintOf(on, "hover") : Colors.actionHover };
};

type BaseProps = ChoiceDefaults & Look<ChoiceColors, ChoiceParts>;
/**
 * Internal: the round area of a checkbox or a radio button, with the ripple. The native input lies over the icon, and a label around both
 * passes a press on to it.
 */
export const SwitchBase = (p: BaseProps & { isOn: boolean; isEnabled: boolean; offColor: string | undefined }, own: OwnModifiers, input: (modifier: ModifierChain) => void, icon: Content): void => {
  const { size = "medium", edge, isOn, isEnabled, parts = {} } = p;
  const { on, over } = choiceColors(p);
  let m = Modifier.css({
    display: "inline-flex", "align-items": "center", "justify-content": "center", "vertical-align": "middle", "flex-shrink": "0", position: "relative", padding: "9px", "border-radius": "50%",
    "background-color": "transparent", cursor: isEnabled ? "pointer" : "default", "user-select": "none", "-webkit-user-select": "none", [ICON_SIZE]: size === "small" ? "1.25rem" : "1.5rem",
  }).color(isEnabled ? (isOn && on) || (p.offColor ?? Colors.textSecondary) : Colors.actionDisabled);
  if (!p.disableRipple && isEnabled) m = m.transition(createTransition("background-color", { duration: "shortest" })).then(ripple({ centered: true })).hover((at) => at.css({ "background-color": over }));
  if (edge) m = m.css({ [`margin-inline-${edge}`]: size === "small" ? "-3px" : "-12px" });
  Element("span", { modifier: m.overrideWith(lookModifier({ shape: p.shape, contentPadding: p.contentPadding })).overrideWith(parts.control).overrideWith(own.outer) }, () => {
    input(COVER.then(own.input).overrideWith(parts.input));
    icon();
  });
};
