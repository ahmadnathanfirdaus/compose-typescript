import { flushSync } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import type { ToggleableState } from "../../style/modifier/selection.ts";
import { Element, type WithModifier } from "../element.ts";
import { useTouchCss } from "../overlay/touch-size.ts";
import { Text } from "../text/text.ts";
import { choiceInput, choiceRow } from "./choice.ts";

export interface TriStateCheckboxProps extends WithModifier {
  state: ToggleableState;
  /** The app decides what comes next. Usually "indeterminate" turns everything on. */
  onClick: () => void;
  label: string;
  hideLabel?: boolean;
  enabled?: boolean;
  name?: string;
}

/** One state for a parent, from those of its children. */
export const toggleableStateOf = (children: readonly boolean[]): ToggleableState =>
  children.every(Boolean) && children.length ? "on" : children.some(Boolean) ? "indeterminate" : "off";

/** A checkbox for a group: on, off, or a dash when only some of its children are on. */
export const TriStateCheckbox = (p: TriStateCheckboxProps): void => {
  useTouchCss();
  const { state } = p;
  const latest = rememberUpdatedState(state);
  const ref = rememberElementRef<HTMLInputElement>();
  // HTML has no attribute for this, only a property.
  const showDash = () => { ref.current!.indeterminate = latest.value === "indeterminate"; };

  Element("label", { modifier: choiceRow.then(p.modifier) }, () => {
    Element("input", {
      ref, modifier: choiceInput, checked: state === "on",
      attrs: { type: "checkbox", name: p.name, disabled: p.enabled === false, "aria-label": p.hideLabel ? p.label : null },
      on: {
        change: () => {
          p.onClick();
          flushSync();
          // A click always removes the dash, also when the app keeps the state.
          showDash();
        },
      },
    });
    if (!p.hideLabel) Text(p.label);
  });
  DisposableEffect(state, showDash);
};
