import { Modifier, type ModifierChain } from "../modifier.ts";
import { focusGroup, type FocusGroupOptions } from "./focus.ts";
import type { ClickableOptions } from "./interaction.ts";
import { selectedAttribute } from "./semantics.ts";

export type ToggleableState = "on" | "off" | "indeterminate";

export interface ToggleableOptions extends ClickableOptions {
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** "checkbox" (the default), "switch", or "button" for a button that stays pressed. */
  role?: "checkbox" | "switch" | "button";
}
/** One callback for each value it can switch to, so chains with the same onValueChange stay equal. */
const switches = new WeakMap<(value: boolean) => void, Record<"true" | "false", () => void>>();
const switchTo = (value: boolean, onValueChange: (value: boolean) => void): (() => void) => {
  let own = switches.get(onValueChange);
  if (!own) switches.set(onValueChange, (own = { true: () => onValueChange(true), false: () => onValueChange(false) }));
  return own[`${value}`];
};

/** On or off, for assistive technology and the keyboard too. For forms, prefer Checkbox and Switch. */
export const toggleable = ({ value, onValueChange, role = "checkbox", ...o }: ToggleableOptions): ModifierChain =>
  Modifier.clickable(switchTo(!value, onValueChange), { ...o, role }).attr(selectedAttribute(role), String(value));

export interface TriStateToggleableOptions extends ClickableOptions {
  state: ToggleableState;
  onClick: () => void;
}
/** Like toggleable(), with "indeterminate" for a parent whose children are partly on. */
export const triStateToggleable = ({ state, onClick, role = "checkbox", ...o }: TriStateToggleableOptions): ModifierChain =>
  Modifier.clickable(onClick, { ...o, role })
    .attr(selectedAttribute(role), state === "indeterminate" ? "mixed" : String(state === "on"));

export interface SelectableOptions extends ClickableOptions {
  selected: boolean;
  onClick: () => void;
  /** "radio" (the default), "tab", "option", and so on. Must match the role of the group. */
  role?: string;
}
/** One choice out of several. Put the choices in a container with selectableGroup(). */
export const selectable = ({ selected, onClick, role = "radio", ...o }: SelectableOptions): ModifierChain =>
  Modifier.clickable(onClick, { ...o, role }).attr(selectedAttribute(role), String(selected));

export interface SelectableGroupOptions extends FocusGroupOptions {
  /** What the choices are together, e.g. "Payment method". */
  label?: string;
  role?: "radiogroup" | "tablist" | "listbox" | "group";
}
/** The container of selectable() choices: one Tab stop, and arrow keys move. In a radio group they select as well. */
export const selectableGroup = ({ label, role = "radiogroup", ...o }: SelectableGroupOptions = {}): ModifierChain =>
  Modifier.semantics({ role, label }).then(focusGroup({
    selectOnFocus: role === "radiogroup", orientation: role === "tablist" ? "horizontal" : "both", ...o,
  }));
