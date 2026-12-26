import { key } from "../../runtime/composer.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import type { ChoiceProps } from "./choice-input.ts";

export interface SelectOption {
  value: string;
  label: string;
  enabled?: boolean;
}
export interface SelectOptionGroup {
  label: string;
  options: readonly SelectOption[];
  enabled?: boolean;
}
export interface SelectState {
  /** The text of the chosen option, or the placeholder. */
  label: string;
  /** Undefined while the placeholder shows. */
  selected?: SelectOption;
  isEnabled: boolean;
}

export interface BasicSelectProps extends ChoiceProps {
  value: string;
  onValueChange: (value: string) => void;
  /** Choices, and groups of choices with a title. */
  options: readonly (SelectOption | SelectOptionGroup)[];
  /** Empty first option, e.g. "Choose a service". */
  placeholder?: string;
  name?: string;
  required?: boolean;
}

// The <select> lies on top without being seen, so the browser opens its own list, as large and as usable as always.
// Its text is not hidden with opacity, because the focus ring would go too. The options need their color back.
const useDrawnSelectCss = widgetCss("drawn-select", [
  "[data-k-select]{position:relative;display:inline-block}[data-k-select]>[aria-hidden]{display:contents}",
  "[data-k-select]>select{appearance:none;-webkit-appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;" +
    "border:0;border-radius:inherit;background:none;color:transparent;forced-color-adjust:none}",
  "[data-k-select]>select :is(option,optgroup){color:CanvasText;background:Canvas}",
]);

const isGroup = (o: SelectOption | SelectOptionGroup): o is SelectOptionGroup => "options" in o;

const Options = ({ options }: { options: readonly (SelectOption | SelectOptionGroup)[] }): void => {
  for (const o of options) {
    if (isGroup(o)) key(`group:${o.label}`, () => Element("optgroup", { attrs: { label: o.label, disabled: o.enabled === false } }, () => Options(o)));
    else key(o.value, () => Element("option", { attrs: { value: o.value, disabled: o.enabled === false }, text: o.label }));
  }
};

/**
 * The <select> of the browser. Give it a look with `modifier`, without its own arrow through css({ appearance: "none" }).
 * With content, that is what people see, and a click anywhere on it opens the list:
 *
 *   BasicSelect({ value, onValueChange, options }, ({ label }) => { BasicText(label); Icon(ARROW); });
 */
export const BasicSelect = (p: BasicSelectProps, content?: (state: SelectState) => void): void => {
  const { value, placeholder, options } = p;
  const select = (modifier: ModifierChain) => Element("select", {
    modifier: modifier.then(p.inputModifier), value,
    attrs: { name: p.name, required: p.required, disabled: p.enabled === false, "aria-label": p.contentDescription },
    on: { change: (e) => p.onValueChange(e.currentTarget.value) },
  }, () => {
    if (placeholder) Element("option", { attrs: { value: "" }, text: placeholder });
    Options({ options });
  });
  if (content) DrawnSelect(p, select, content);
  else select(p.modifier ?? Modifier);
};

const DrawnSelect = (p: BasicSelectProps, select: (modifier: ModifierChain) => void, content: (state: SelectState) => void): void => {
  const { value, placeholder, options } = p;
  useDrawnSelectCss();
  const selected = options.flatMap((o) => (isGroup(o) ? o.options : [o])).find((o) => o.value === value);
  Element("div", { modifier: Modifier.attr("data-k-select", "").then(p.modifier) }, () => {
    // Screen readers get the same words from the <select>.
    Element("div", { attrs: { "aria-hidden": "true" } }, () => content({
      selected, label: selected?.label ?? (value === "" ? placeholder : undefined) ?? "", isEnabled: p.enabled !== false,
    }));
    select(Modifier);
  });
};
