import { rememberPresence } from "../../basic/overlay/presence.ts";
import { rememberCombobox, type ComboboxBehavior } from "../../basic/overlay/remember-combobox.ts";
import { key, type Content } from "../../runtime/composer.ts";
import { rememberElementRef, rememberId } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { Element } from "../element.ts";
import { CircularProgressIndicator } from "../feedback/progress.ts";
import { Icon } from "../media/media.ts";
import { floating, floatingMotion, PopupSurface } from "../overlay/popup-surface.ts";
import { useTouchCss } from "../overlay/touch-size.ts";
import { Text } from "../text/text.ts";
import { FieldFrame, fieldAria, type FieldProps } from "./field.ts";
import { bareInput, FieldBox, type FieldDecoration } from "./field-box.ts";
import { hiddenText } from "./hidden-text.ts";
import { HighlightedText } from "./highlighted-text.ts";
import { OptionRow } from "./option-row.ts";
import { TextInput, type TextInputBehavior } from "./text-input.ts";

export interface AutocompleteProps<T> extends ComboboxBehavior<T>, Omit<FieldProps, "enabled">, FieldDecoration, Omit<TextInputBehavior, "value" | "onValueChange"> {
  /** Chosen options, drawn before the text. */
  chips?: Content;
  /** Draws an option. By default its text, with the words that were typed in bold. */
  optionContent?: (option: T, query: string) => void;
  placeholder?: string;
  autocomplete?: string;
}

const Chevron = () => Icon("M6 9l6 6 6-6", { size: 18 });
const listLook = floating.padding(6);
const note = Modifier.css({ display: "flex", "align-items": "center", gap: "10px" }).color(Colors.muted).padding({ horizontal: 12, vertical: 10 });

/**
 * A text field with a list to choose from; in Compose this is an ExposedDropdownMenuBox around a TextField.
 * Arrow keys walk through the list, Enter chooses, and Escape closes it.
 */
export const Autocomplete = <T>(p: AutocompleteProps<T>): void => {
  useTouchCss();
  const { accepts = "any", optionText = String, enabled = true } = p;
  const messageId = rememberId("field");
  const inputId = rememberId("field");
  const labelId = rememberId("field");
  const box = rememberElementRef();
  const combobox = rememberCombobox(p);
  const { expanded, options, query, status, isFixed, listId } = combobox;

  const trailingIcon = p.trailingIcon ?? (accepts === "any" ? undefined : Chevron);
  FieldFrame(p, messageId, () => {
    FieldBox({
      invalid: Boolean(p.error), variant: p.variant, leadingIcon: p.leadingIcon, prefix: p.prefix, suffix: p.suffix, chips: p.chips, trailingIcon,
      modifier: Modifier.ref(box),
    }, () => {
      TextInput({
        tag: "input",
        modifier: bareInput({ leadingIcon: p.leadingIcon, prefix: p.prefix, suffix: p.suffix, trailingIcon }).widthIn({ min: p.chips ? 120 : 0 })
          .css(isFixed ? { cursor: "pointer", "text-overflow": "ellipsis" } : {}),
        value: p.value, visualTransformation: p.visualTransformation, inputTransformation: p.inputTransformation, onKeyEvent: p.onKeyEvent,
        autofocus: p.autofocus, maxLength: p.maxLength, onValueChange: combobox.onType,
        attrs: {
          type: "text", role: "combobox", id: inputId, name: p.name, placeholder: p.placeholder, required: p.required, disabled: !enabled,
          readonly: isFixed || p.readOnly, autocomplete: p.autocomplete ?? "off", ...fieldAria(p, messageId), "aria-labelledby": p.hideLabel ? null : labelId,
          ...combobox.attributes,
        },
        on: { click: combobox.onClick, blur: combobox.onBlur, keydown: combobox.onKeyDown },
      });
    });
  }, { inputId, labelId });
  // Always there, because screen readers only announce changes inside an existing role=status.
  Element("span", { modifier: hiddenText, attrs: { role: "status" }, text: expanded ? status ?? "" : "" });

  const presence = rememberPresence(expanded);
  if (!presence) return;
  PopupSurface({
    open: expanded, presence, onDismiss: combobox.close, anchor: () => box.current, matchAnchorWidth: true, gap: 4, maxHeight: 320, modifier: listLook, ...floatingMotion,
    // Pressing anywhere in the list must not take the focus away from the text.
    on: { mousedown: (e: MouseEvent) => e.preventDefault() },
  }, () => {
    if (p.loading || !options.length) {
      Element("div", { modifier: note, attrs: { "aria-hidden": "true" } }, () => {
        if (p.loading) CircularProgressIndicator({ size: 18, label: p.loadingText ?? "" });
        if (status) Text(status);
      });
    }
    Element("div", { attrs: { role: "listbox", id: listId, "aria-label": p.label, "aria-multiselectable": p.multiple ? "true" : null } }, () => {
      for (const { option, id, isActive, isSelected, isEnabled, choose } of options) {
        key(id, () => OptionRow({ id, active: isActive, enabled: isEnabled, selected: isSelected, onClick: choose }, () => {
          if (p.optionContent) p.optionContent(option, query);
          else HighlightedText(optionText(option), { query });
          if (isSelected) Icon("M5 12.5l4.5 4.5L19 7.5", { size: 18, modifier: Modifier.css({ "margin-inline-start": "auto" }) });
        }));
      }
    });
  });
};
