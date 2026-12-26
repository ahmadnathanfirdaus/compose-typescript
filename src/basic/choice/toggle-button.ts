import { useForcedColors } from "../../style/forced-colors.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { LocalIsOneOf } from "./toggle-button-group.ts";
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
/**
 * A button that stays pressed. Keep its text the same: assistive technology says whether it is on. In a BasicToggleButtonGroup with
 * one choice it is a radio button, which a press only ever switches on.
 */
export const BasicToggleButton = (p: BasicToggleButtonProps, content: (state: ToggleButtonState) => void): void => {
  const { checked, onCheckedChange, modifier, ...rest } = p;
  const isOneOf = LocalIsOneOf.current;
  const state = isOneOf ? Modifier.attrs({ role: "radio", "aria-checked": String(checked) }) : pressedState(checked);
  BasicButton({ ...rest, onClick: () => onCheckedChange(isOneOf || !checked), modifier: state.then(modifier) },
    (state) => content({ ...state, isChecked: checked }));
};
