import { DisposableEffect } from "../../runtime/effects.ts";
import type { Content } from "../../runtime/composer.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import { fieldAttributes, givenAttributes, type FieldIds } from "../text/field-parts.ts";
import { holds } from "./holds.ts";
import { plain, usePlainCss } from "./plain.ts";
import type { OptionId } from "./option-source.ts";
import type { Picker } from "./remember-picker.ts";

const CONTROLS = "a[href],button,input,select,textarea,[tabindex],dialog,[popover]";

export interface PickerTriggerProps {
  label: string;
  field?: FieldIds;
  invalid?: boolean;
  required?: boolean;
  enabled?: boolean;
  readOnly?: boolean;
  /** Forms send the id, or one entry per id. */
  name?: string;
  modifier?: ModifierChain;
}

/** For the box around the trigger: a press anywhere in it opens the list, which then lies next to the box. */
export const pickerBox = <T, Id extends OptionId>(picker: Picker<T, Id>): ModifierChain => {
  const { memory } = picker;
  return holds(memory.box).attach<Picker<T, Id>>({
    name: "pickerBox", value: picker,
    setup: (box, read) => {
      const controller = new AbortController();
      const { signal } = controller;
      // The focus stays in the search field, or the list would close and this very press would open it again.
      box.addEventListener("mousedown", (e) => { if (read().isOpen) e.preventDefault(); }, { signal });
      box.addEventListener("click", (e) => {
        const control = (e.target as HTMLElement).closest(CONTROLS);
        if (e.defaultPrevented || (control && control !== box && (box.contains(control) || !control.isConnected))) return;
        // A label around it would press the trigger once more.
        e.preventDefault();
        read().toggle();
      }, { signal });
      return () => controller.abort();
    },
  });
};

/** A press on the label of a <select> only moves the focus there, while that of a button would press it. */
const focusOnly = (e: MouseEvent, trigger: HTMLElement): void => {
  const target = e.target as HTMLElement;
  if (e.defaultPrevented || target.closest(CONTROLS)) return;
  e.preventDefault();
  trigger.focus();
};

// Not hidden from the browser, which has to point at it when a form is sent without a choice.
const proxy = Modifier.position("absolute").size(1).padding(0).css({ opacity: "0", border: "0", "pointer-events": "none", "align-self": "end" });

/** The message of the browser is gone as soon as the focus leaves it, so only the next key goes on to the button. */
const passOn = <T, Id extends OptionId>(e: KeyboardEvent, picker: Picker<T, Id>): void => {
  if (e.key === "Tab" || e.key === "Escape") return;
  if (e.key === "Enter" || e.key === " ") picker.open();
  else picker.onTriggerKey(e);
  e.preventDefault();
};

/** The closed control: a button that says what is chosen, and what a form needs. */
export const PickerTrigger = <T, Id extends OptionId>(picker: Picker<T, Id>, p: PickerTriggerProps, content: Content): void => {
  usePlainCss();
  const { memory, isOpen, chosen } = picker;
  const { trigger } = memory;
  const isOff = p.enabled === false;
  const named = fieldAttributes(p.field, p.invalid);
  Element("button", {
    modifier: plain.then(holds(trigger)).then(p.modifier),
    attrs: givenAttributes({
      type: "button", role: "combobox", disabled: isOff, "aria-label": named["aria-labelledby"] ? undefined : p.label, ...named,
      "aria-haspopup": "dialog", "aria-expanded": String(isOpen) as "true", "aria-controls": isOpen ? picker.panelId : undefined,
      "aria-required": p.required ? "true" : undefined, "aria-readonly": p.readOnly ? "true" : undefined,
    }),
    on: { click: picker.toggle, keydown: picker.onTriggerKey },
  }, content);
  if (p.name && !isOff) for (const { id } of chosen) Element("input", { attrs: { type: "hidden", name: p.name, value: String(id) } });
  if (p.required && !isOff && !chosen.length) {
    Element("input", {
      modifier: proxy, attrs: { type: "text", required: true, tabindex: -1, "aria-hidden": "true", "aria-label": p.label },
      on: { keydown: (e) => passOn(e, picker), focusout: (e) => { e.currentTarget.value = ""; } },
    });
  }
  DisposableEffect(trigger, () => {
    const controller = new AbortController();
    const button = trigger.current as HTMLButtonElement | null;
    for (const label of button?.labels ?? []) label.addEventListener("click", (e) => focusOnly(e, button!), { signal: controller.signal });
    return () => controller.abort();
  });
};
