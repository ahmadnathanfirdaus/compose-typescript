import type { Content } from "../../runtime/composer.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";

/** What checkboxes, switches, and radio buttons share. */
export interface ChoiceProps extends WithModifier {
  enabled?: boolean;
  /** Name for screen readers. Text in the content, or in a <label> around it, names it as well. */
  contentDescription?: string;
  /** For the native input when there is content: an id, or another focus ring. Without content it is the same element as `modifier`. */
  inputModifier?: ModifierChain;
}

// The input lies over what is drawn, see-through instead of hidden. So its focus ring goes around all of it, the
// message of a required field shows up in the right place, and screen readers find it under the finger. The label
// passes clicks on to it, and a link inside the label still works.
const useDrawnCss = widgetCss("drawn-choice", [
  // A larger touch area belongs below the content, or it would cover that link.
  "[data-k-choice]{position:relative;display:inline-block;isolation:isolate}[data-k-choice]::after{z-index:-1}",
  "[data-k-over]{appearance:none;-webkit-appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;" +
    "border:0;border-radius:inherit;background:none;pointer-events:none}",
]);

interface ChoiceInput extends ChoiceProps {
  type: "checkbox" | "radio";
  role?: "switch";
  checked: boolean;
  name?: string;
  value?: string;
  required?: boolean;
  onChange: (input: HTMLInputElement) => void;
  /** For what the component itself needs from the input. */
  behavior?: ModifierChain;
}
/** Internal: the native input alone, or below what people draw. */
export const ChoiceInput = (p: ChoiceInput, content?: Content): void => {
  const input = (modifier: ModifierChain) => Element("input", {
    modifier: modifier.then(p.behavior).then(p.inputModifier), checked: p.checked,
    attrs: { type: p.type, role: p.role, name: p.name, value: p.value, required: p.required, disabled: p.enabled === false, "aria-label": p.contentDescription },
    on: { change: (e) => p.onChange(e.currentTarget) },
  });
  if (!content) return input(p.modifier ?? Modifier);
  useDrawnCss();
  Element("label", { modifier: Modifier.attr("data-k-choice", "").then(p.modifier) }, () => {
    input(Modifier.attr("data-k-over", ""));
    content();
  });
};
