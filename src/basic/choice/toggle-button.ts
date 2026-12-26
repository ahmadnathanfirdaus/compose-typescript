import { useForcedColors } from "../../style/forced-colors.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { BasicButton, type BasicButtonProps, type ButtonState } from "./button.ts";

/** Internal: tells assistive technology whether a button is on. */
export const pressedState = (checked: boolean): ModifierChain => {
  useForcedColors();
  return Modifier.attr("aria-pressed", String(checked));
};

export interface ToggleButtonState extends ButtonState {
  isChecked: boolean;
}
export interface BasicToggleButtonProps extends Omit<BasicButtonProps, "onClick" | "type"> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}
/** A button that stays pressed. Keep its text the same: assistive technology says whether it is on. */
export const BasicToggleButton = (p: BasicToggleButtonProps, content: (state: ToggleButtonState) => void): void => {
  const { checked, onCheckedChange, modifier, ...rest } = p;
  BasicButton({ ...rest, onClick: () => onCheckedChange(!checked), modifier: pressedState(checked).then(modifier) },
    (state) => content({ ...state, isChecked: checked }));
};
