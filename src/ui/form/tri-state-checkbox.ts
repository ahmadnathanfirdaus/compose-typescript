import { BasicTriStateCheckbox } from "../../basic/choice/checkbox.ts";
import type { ToggleableState } from "../../style/modifier/selection.ts";
import { Element, type WithModifier } from "../element.ts";
import { useTouchCss } from "../overlay/touch-size.ts";
import { Text } from "../text/text.ts";
import { choiceInput, choiceRow } from "./choice.ts";

export { toggleableStateOf } from "../../basic/choice/checkbox.ts";

export interface TriStateCheckboxProps extends WithModifier {
  state: ToggleableState;
  /** The app decides what comes next. Usually "indeterminate" turns everything on. */
  onClick: () => void;
  label: string;
  hideLabel?: boolean;
  enabled?: boolean;
  name?: string;
}
/** A checkbox for a group: on, off, or a dash when only some of its children are on. */
export const TriStateCheckbox = (p: TriStateCheckboxProps): void => {
  useTouchCss();
  Element("label", { modifier: choiceRow.then(p.modifier) }, () => {
    BasicTriStateCheckbox({
      state: p.state, onClick: p.onClick, name: p.name, enabled: p.enabled,
      contentDescription: p.hideLabel ? p.label : undefined, modifier: choiceInput,
    });
    if (!p.hideLabel) Text(p.label);
  });
};
