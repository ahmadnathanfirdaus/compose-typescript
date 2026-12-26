import { BasicToggleButton, compositionLocalOf, mix, touchTarget, widgetCss, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { GROUP, joinedCorners, LocalGroup } from "../button/joined.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { ICON_SIZE } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import type { WithRipple } from "../press/pressable.ts";
import { ripple } from "../press/ripple.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { Colors, createTransition, dense, Shape } from "../theme/theme.ts";
import { lightDark, tintOf } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";

/** `selected` is the text while it is on, and the area behind it follows from it. */
export interface ToggleButtonDefaults extends Look<"container" | "content" | "border" | "selected">, WithRipple {
  /** Default: "medium" */
  size?: "small" | "medium" | "large";
  /** While it is on. Default: "standard", without a color */
  color?: "standard" | ColorName;
  /** As wide as what is around it. */
  fullWidth?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { toggleButton: ToggleButtonDefaults }
}
export interface ToggleButtonProps extends WithModifier, ToggleButtonDefaults {
  /** In a ToggleButtonGroup: what the group knows it by. */
  value?: string;
  /** On its own. In a group the group says it. */
  checked?: boolean;
  /** Gets the new state after a press. */
  onCheckedChange?: (checked: boolean) => void;
  /** Name for screen readers when there is only an icon. Keep it the same: they say by themselves whether it is on. */
  contentDescription?: string;
  /** false switches it off. Default: true */
  enabled?: boolean;
}

/** Internal: the group around it. */
export interface ToggleScope {
  isOn: (value: string) => boolean;
  toggle: (value: string, isOn: boolean) => void;
}
export const LocalToggleScope = compositionLocalOf<ToggleScope | undefined>(() => undefined);

const TOGGLE = "data-m-toggle";
const [ROW, COLUMN] = [`[${GROUP}=horizontal]>`, `[${GROUP}=vertical]>`];
const AFTER = `[${TOGGLE}]:not(:first-child)`;
const AFTER_ON = `[${TOGGLE}=on]+[${TOGGLE}=on]`;
/** One line between two of them: that of the one before. Two that are on have none, so they look like one area. */
const useToggleCss = widgetCss("material-toggle", [
  `${ROW}${AFTER}{--m-start:transparent}${COLUMN}${AFTER}{--m-top:transparent}`,
  `${ROW}${AFTER_ON}{--m-start-width:0px;--m-pull:0px}${COLUMN}${AFTER_ON}{--m-top-width:0px;--m-pull:0px}`,
]);

const SIZES = { small: { room: 7, fontSize: "0.8125rem" }, medium: { room: 11, fontSize: undefined }, large: { room: 15, fontSize: "0.9375rem" } };
const areaOf = (color: string, light: number, dark: number): string => lightDark(mix(color, light, "transparent"), mix(color, dark, "transparent"));

const lookOf = (p: ToggleButtonDefaults, isOn: boolean, isEnabled: boolean, isInGroup: boolean): ModifierChain => {
  const { size = "medium", color = "standard", colors = {} } = p;
  const { room, fontSize } = SIZES[size];
  const accent = colors.selected ?? (color === "standard" ? undefined : colorRole(color).text);
  const line = isEnabled ? colors.border ?? Colors.divider : Colors.actionDisabledBackground;
  const content = !isEnabled ? Colors.actionDisabled : isOn ? accent ?? Colors.textPrimary : colors.content ?? Colors.actionActive;
  const [area, over] = isOn
    ? accent ? [tintOf(accent, "selected"), areaOf(accent, 12, 24)] : [Colors.actionSelected, lightDark("rgb(0 0 0/.12)", "rgb(255 255 255/.24)")]
    : [colors.container ?? "transparent", colors.container ?? Colors.actionHover];
  let m = variantModifier("button").css({
    display: "inline-flex", "align-items": "center", "justify-content": "center", "vertical-align": "middle", position: "relative", cursor: isEnabled ? "pointer" : "default", "user-select": "none",
    "-webkit-user-select": "none", "background-color": area, "border-radius": isInGroup ? joinedCorners() : Shape.borderRadius, padding: `${dense(room)} ${room}px`, [ICON_SIZE]: "1.5rem",
  }).color(content).border(1, line).transition(createTransition(["background-color", "color"], { duration: "shortest" }));
  if (isEnabled) m = m.hover((at) => at.css({ "background-color": over }));
  if (fontSize) m = m.css({ "font-size": fontSize });
  if (p.fullWidth) m = m.fillMaxWidth();
  if (isInGroup) {
    m = m.css({
      "border-inline-start": `var(--m-start-width,1px) solid var(--m-start,${line})`, "border-top": `var(--m-top-width,1px) solid var(--m-top,${line})`,
    }).focus((at) => at.css({ "z-index": "1" }));
  }
  return m.overrideWith(lookModifier(isInGroup && p.shape !== undefined ? { ...p, shape: joinedCorners(typeof p.shape === "number" ? `${p.shape}px` : p.shape) } : p));
};

/**
 * A button that stays pressed: bold, a filter, a view. On its own it is on or off, and in a ToggleButtonGroup the group knows which are:
 *
 *   ToggleButton({ checked: isBold, onCheckedChange, contentDescription: "Bold" }, () => SvgIcon(BOLD));
 */
export const ToggleButton = (props: ToggleButtonProps, content: Content): void => {
  useToggleCss();
  const p: ToggleButtonProps = { ...props, ...lookFor("toggleButton", props) };
  const { value, onCheckedChange, contentDescription } = p;
  const group = LocalToggleScope.current;
  const around = LocalGroup.current;
  if (import.meta.env.DEV && group && value === undefined) throw new Error("A ToggleButton in a ToggleButtonGroup needs a value.");
  const isOn = p.checked ?? (group !== undefined && group.isOn(value!));
  const enabled = isEnabledHere(p.enabled);
  let look = lookOf(p, isOn, enabled, around !== undefined).attr(TOGGLE, isOn ? "on" : "");
  // In a group the areas for fingers would lie on each other, and two that are on have no line between them.
  look = around === undefined ? look.then(touchTarget()) : look.css({ [around === "horizontal" ? "margin-inline-start" : "margin-top"]: "var(--m-pull,0px)" });
  if (!p.disableRipple && enabled) look = look.then(ripple());
  BasicToggleButton({
    checked: isOn, enabled, contentDescription, modifier: look.overrideWith(p.modifier),
    onCheckedChange: (next) => { onCheckedChange?.(next); if (p.checked === undefined) group?.toggle(value!, next); },
  }, () => InheritText(content));
};
