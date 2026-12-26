import type { Content } from "../../framework.ts";
import { pressedState } from "../../building-blocks/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { heldDown } from "../look/relief.ts";
import { selectedContentOf } from "../theme/color-from-accent.ts";
import { Colors } from "../theme/theme.ts";
import { Button, IconButton, type ButtonColors, type ButtonProps, type ButtonVariant, type IconButtonProps, type IconButtonVariant } from "./button.ts";

/** `selected` and `selectedContent` are the colors while it is on. */
export interface ToggleButtonLook extends Look<ButtonColors | "selected" | "selectedContent", "icon" | "spinner"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { toggleButton: ToggleButtonLook; iconToggleButton: ToggleButtonLook }
}

interface Toggle {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

const ON: Record<ButtonVariant, readonly [color: string, content: string]> = {
  filled: [Colors.primary, Colors.onPrimary],
  tonal: [Colors.primaryContainer, Colors.onPrimaryContainer],
  elevated: [Colors.surfaceVariant, Colors.onSurface],
  outlined: [Colors.surfaceVariant, Colors.onSurface],
  text: [Colors.surfaceVariant, Colors.onSurface],
};
/** Goes below what the caller says, so a background of their own counts in both states. */
const stateOf = (checked: boolean, variant: ButtonVariant, { colors = {} }: ToggleButtonLook) => {
  if (!checked) return pressedState(false);
  const [color, content] = ON[variant];
  // Something quiet has a line around it that nobody sees, and a key that is on needs none either.
  return pressedState(true).then(heldDown(colors.selected ?? color, selectedContentOf(colors, content))).css({ "border-color": colors.border ?? "transparent" })
    .hover((m) => m.css({ filter: "brightness(0.97)" }));
};

export interface ToggleButtonProps extends Omit<ButtonProps, "onClick" | "type" | "colors">, Toggle, ToggleButtonLook {
  /** Look while on. `variant` is the look while off. */
  checkedVariant?: ButtonVariant;
}
/** A button that stays down while it is on, such as "Follow". Keep its text the same: assistive technology says whether it is on. */
export const ToggleButton = (props: ToggleButtonProps, content: Content): void => {
  const p = { ...props, ...lookFor("toggleButton", props) };
  const { checked, onCheckedChange, checkedVariant = "tonal", variant = "outlined", modifier, ...rest } = p;
  Button({ ...rest, variant, onClick: () => onCheckedChange(!checked), modifier: stateOf(checked, checkedVariant, p).overrideWith(modifier) }, content);
};

export interface IconToggleButtonProps extends Omit<IconButtonProps, "onClick" | "type" | "colors">, Toggle, ToggleButtonLook {
  checkedVariant?: IconButtonVariant;
}
/** An icon that is on or off, such as a bookmark. The content can show a filled icon while `checked`. */
export const IconToggleButton = (props: IconToggleButtonProps, content: Content): void => {
  const p = { ...props, ...lookFor("iconToggleButton", props) };
  const { checked, onCheckedChange, checkedVariant = "tonal", variant = "standard", modifier, ...rest } = p;
  const on = checkedVariant === "standard" ? "text" : checkedVariant;
  IconButton({ ...rest, variant, onClick: () => onCheckedChange(!checked), modifier: stateOf(checked, on, p).overrideWith(modifier) }, content);
};
