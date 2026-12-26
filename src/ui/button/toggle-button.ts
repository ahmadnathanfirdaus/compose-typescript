import { pressedState } from "../../basic/choice/toggle-button.ts";
import type { Content } from "../../runtime/composer.ts";
import { Button, IconButton, type ButtonProps, type ButtonVariant, type IconButtonProps, type IconButtonVariant } from "./button.ts";

interface Toggle {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export interface ToggleButtonProps extends Omit<ButtonProps, "onClick" | "type">, Toggle {
  /** Look while on. `variant` is the look while off. */
  checkedVariant?: ButtonVariant;
}
/** A button that stays pressed, such as "Follow". Keep its text the same: assistive technology says whether it is on. */
export const ToggleButton = (p: ToggleButtonProps, content: Content): void => {
  const { checked, onCheckedChange, checkedVariant = "filled", variant = "outlined", modifier, ...rest } = p;
  Button({ ...rest, variant: checked ? checkedVariant : variant, onClick: () => onCheckedChange(!checked), modifier: pressedState(checked).then(modifier) }, content);
};

export interface IconToggleButtonProps extends Omit<IconButtonProps, "onClick" | "type">, Toggle {
  checkedVariant?: IconButtonVariant;
}
/** An icon that is on or off, such as a bookmark. The content can show a filled icon while `checked`. */
export const IconToggleButton = (p: IconToggleButtonProps, content: Content): void => {
  const { checked, onCheckedChange, checkedVariant = "tonal", variant = "standard", modifier, ...rest } = p;
  IconButton({ ...rest, variant: checked ? checkedVariant : variant, onClick: () => onCheckedChange(!checked), modifier: pressedState(checked).then(modifier) }, content);
};
