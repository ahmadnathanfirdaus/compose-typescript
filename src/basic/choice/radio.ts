import { flushSync, type Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { rememberId, rememberUpdatedState } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { ChoiceInput, type ChoiceProps } from "./choice-input.ts";

interface RadioScope {
  name: string;
  value: string;
  enabled: boolean;
  required?: boolean;
  select: (input: HTMLInputElement) => void;
}
const LocalRadioScope = compositionLocalOf<RadioScope>(() => {
  throw new Error("BasicRadio has to be inside a BasicRadioGroup.");
});

export interface BasicRadioGroupProps extends WithModifier {
  /** What is being chosen, for screen readers. A <legend> as the first child does the same, and is seen as well. */
  label?: string;
  /** The value of the chosen BasicRadio. "" when nothing is chosen yet. */
  value: string;
  onValueChange: (value: string) => void;
  /** Forms send the chosen value under this name. */
  name?: string;
  required?: boolean;
  enabled?: boolean;
}
/** Exactly one of several, as a <fieldset>. The arrow keys, and that only one of them can be on, come from the browser. */
export const BasicRadioGroup = (p: BasicRadioGroupProps, content: Content): void => {
  const { value, enabled = true, required } = p;
  const name = p.name ?? rememberId("radio");
  const latest = rememberUpdatedState(p);
  const select = (input: HTMLInputElement) => {
    const group = input.closest("fieldset");
    latest.value.onValueChange(input.value);
    flushSync();
    // When the app keeps the old choice, the browser has already turned that one off.
    for (const radio of group?.querySelectorAll<HTMLInputElement>("input[type=radio]") ?? []) {
      if (radio.name === input.name) radio.checked = radio.value === latest.value.value;
    }
  };
  Element("fieldset", { modifier: Modifier.attrs({ "aria-label": p.label }).then(p.modifier), attrs: { disabled: !enabled } },
    () => CompositionLocalProvider([LocalRadioScope.provides({ name, value, enabled, required, select })], content));
};

export interface RadioState {
  isSelected: boolean;
  isEnabled: boolean;
}
export interface BasicRadioProps extends ChoiceProps {
  /** Unique within the group. */
  value: string;
}
/** One choice of a BasicRadioGroup. With content, that takes the place of the round button of the browser. */
export const BasicRadio = (p: BasicRadioProps, content?: (state: RadioState) => void): void => {
  const group = LocalRadioScope.current;
  const isSelected = group.value === p.value;
  ChoiceInput({ ...p, type: "radio", name: group.name, required: group.required, checked: isSelected, onChange: group.select },
    content && (() => content({ isSelected, isEnabled: group.enabled && p.enabled !== false })));
};
