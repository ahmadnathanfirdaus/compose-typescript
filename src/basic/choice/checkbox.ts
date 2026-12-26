import { flushSync } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { rememberUpdatedState } from "../../runtime/remember.ts";
import type { ToggleableState } from "../../style/modifier/selection.ts";
import { rememberElementHandle } from "./element-handle.ts";
import { ChoiceInput, type ChoiceProps } from "./choice-input.ts";

export interface ToggleState {
  isChecked: boolean;
  isEnabled: boolean;
}
/** For a control that is part of a form. */
export interface SubmittedChoiceProps extends ChoiceProps {
  /** Forms send it while the control is on. */
  name?: string;
  /** What forms send. Browsers send "on" when it is left out. */
  value?: string;
  required?: boolean;
}

export interface BasicCheckboxProps extends SubmittedChoiceProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}
/**
 * The checkbox of the browser. With content, that takes the place of the box:
 *
 *   BasicCheckbox({ checked, onCheckedChange }, ({ isChecked }) => { Icon(isChecked ? FULL : EMPTY); BasicText("Agree"); });
 */
export const BasicCheckbox = (p: BasicCheckboxProps, content?: (state: ToggleState) => void): void => {
  const { checked, onCheckedChange, ...rest } = p;
  ChoiceInput({ ...rest, type: "checkbox", checked, onChange: (input) => onCheckedChange(input.checked) },
    content && (() => content({ isChecked: checked, isEnabled: p.enabled !== false })));
};

/** One state for a parent, from those of its children. */
export const toggleableStateOf = (children: readonly boolean[]): ToggleableState =>
  children.every(Boolean) && children.length ? "on" : children.some(Boolean) ? "indeterminate" : "off";

export interface TriState extends ToggleState {
  /** Only some of the children are on. `isChecked` is false then. */
  isIndeterminate: boolean;
}
export interface BasicTriStateCheckboxProps extends SubmittedChoiceProps {
  state: ToggleableState;
  /** The app decides what comes next. Usually "indeterminate" turns everything on. */
  onClick: () => void;
}
/** A checkbox for a group: on, off, or neither when only some of its children are on. */
export const BasicTriStateCheckbox = (p: BasicTriStateCheckboxProps, content?: (state: TriState) => void): void => {
  const { state, onClick, ...rest } = p;
  const latest = rememberUpdatedState(state);
  const input = rememberElementHandle<HTMLInputElement>();
  // HTML has no attribute for this, only a property.
  const showDash = () => { if (input.current) input.current.indeterminate = latest.value === "indeterminate"; };
  ChoiceInput({
    ...rest, behavior: input.modifier, type: "checkbox", checked: state === "on",
    onChange: () => {
      onClick();
      flushSync();
      // A click always removes the dash, also when the app keeps the state.
      showDash();
    },
  }, content && (() => content({ isChecked: state === "on", isIndeterminate: state === "indeterminate", isEnabled: p.enabled !== false })));
  DisposableEffect(state, showDash);
};
