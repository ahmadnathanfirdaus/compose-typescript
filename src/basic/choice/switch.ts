import { Modifier } from "../../style/modifier.ts";
import { ChoiceInput } from "./choice-input.ts";
import type { BasicCheckboxProps, ToggleState } from "./checkbox.ts";

export interface BasicSwitchProps extends BasicCheckboxProps {}
/**
 * On or off, right away. Without content it is the switch of the browser in Safari, and a checkbox that calls itself a
 * switch in the others. With content, that takes its place:
 *
 *   BasicSwitch({ checked, onCheckedChange }, ({ isChecked }) => Track(isChecked));
 */
export const BasicSwitch = (p: BasicSwitchProps, content?: (state: ToggleState) => void): void => {
  const { checked, onCheckedChange, ...rest } = p;
  ChoiceInput({
    ...rest, type: "checkbox", role: "switch", checked, onChange: (input) => onCheckedChange(input.checked),
    modifier: content ? p.modifier : Modifier.attr("switch", true).then(p.modifier),
  }, content && (() => content({ isChecked: checked, isEnabled: p.enabled !== false })));
};
