import { key, type Content } from "../../runtime/composer.ts";
import { remember, rememberElementRef, rememberId } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { Element } from "../element.ts";
import { CircularProgressIndicator } from "../feedback/progress.ts";
import { Icon } from "../media/media.ts";
import { floating, PopupSurface } from "../overlay/popup-surface.ts";
import { rememberPresence } from "../overlay/presence.ts";
import { useTouchCss } from "../overlay/touch-size.ts";
import { Text } from "../text/text.ts";
import { ComboboxState } from "./combobox-state.ts";
import { FieldFrame, fieldAria, type FieldProps } from "./field.ts";
import { bareInput, FieldBox, type FieldDecoration } from "./field-box.ts";
import { hiddenText } from "./hidden-text.ts";
import { HighlightedText } from "./highlighted-text.ts";
import { OptionRow } from "./option-row.ts";
import { containsWords, samePlainText } from "./search-text.ts";
import { TextInput, type TextInputBehavior } from "./text-input.ts";

export interface AutocompleteProps<T> extends FieldProps, FieldDecoration, TextInputBehavior {
  /** What can be chosen. For suggestions from a server see rememberSuggestions(), and set filter to "none". */
  options: readonly T[];
  /** The text of an option, for the field and for filtering. */
  optionText?: (option: T) => string;
  /** Unique per option. The text by default. */
  optionKey?: (option: T) => string | number;
  optionEnabled?: (option: T) => boolean;
  /** Marks the chosen ones. */
  isSelected?: (option: T) => boolean;
  onSelect: (option: T) => void;
  /**
   * "any" accepts every text and only makes suggestions. "listed" goes back to the last chosen option when the text is
   * not one of them. "select" cannot be typed in, only opened: a Select with content of your own.
   */
  accepts?: "any" | "listed" | "select";
  /** Which options fit the text. "contains" looks for every word, without regard to accents and capitals. */
  filter?: "contains" | "none" | ((option: T, query: string) => boolean);
  /** The list stays open and the text is cleared after choosing. onSelect then adds or removes the option. */
  multiple?: boolean;
  /** Chosen options, drawn before the text. */
  chips?: Content;
  /** Backspace in an empty field. */
  onRemoveLast?: () => void;
  loading?: boolean;
  /** Shown and read aloud while loading, e.g. "Searching…". */
  loadingText?: string;
  /** Shown when nothing fits. Without it the list stays closed. */
  emptyText?: string;
  /** Read aloud when the list changes, e.g. (count) => `${count} results`. */
  resultsText?: (count: number) => string;
  /** Draws an option. By default its text, with the words that were typed in bold. */
  optionContent?: (option: T, query: string) => void;
  placeholder?: string;
  autocomplete?: string;
  readOnly?: boolean;
  /** Enter while no option is highlighted. */
  onSubmit?: () => void;
  /** At most this many options are drawn. */
  maxOptions?: number;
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
  const { accepts = "any", filter = "contains", multiple = false, optionText = String, maxOptions = 100, value, enabled = true } = p;
  const messageId = rememberId("field");
  const inputId = rememberId("field");
  const labelId = rememberId("field");
  const listId = rememberId("list");
  const box = rememberElementRef();
  const combobox = remember(() => new ComboboxState(listId));
  const open = remember(() => mutableStateOf(false));
  /** Opened without typing, the list shows everything: people want to see what else there is. */
  const isTyping = remember(() => mutableStateOf(false));
  /** What "listed" goes back to. */
  const accepted = remember(() => ({ text: value }));

  const isFixed = accepts === "select";
  const query = isTyping.value && !isFixed ? value : "";
  const fits = (o: T): boolean =>
    filter === "none" || !query.trim() || (filter === "contains" ? containsWords(optionText(o), query) : filter(o, query));
  const options = p.options.filter(fits).slice(0, maxOptions);
  const ids = options.map((o) => `${listId}-${encodeURIComponent(String(p.optionKey?.(o) ?? optionText(o)))}`);
  const active = combobox.active.value;
  const highlighted = active !== null && ids.includes(active) ? active : null;
  const status = p.loading ? p.loadingText : options.length ? p.resultsText?.(options.length) : p.emptyText;
  const expanded = open.value && enabled && (options.length > 0 || Boolean(p.loading || p.emptyText));

  const show = () => {
    if (open.value || !enabled || p.readOnly) return;
    isTyping.value = false;
    open.value = true;
  };
  const close = () => {
    open.value = false;
    isTyping.value = false;
    combobox.reset();
  };
  const choose = (option: T) => {
    accepted.text = multiple ? "" : optionText(option);
    p.onValueChange(accepted.text);
    p.onSelect(option);
    isTyping.value = false;
    if (!multiple) close();
  };
  /** Leaving the field, or Enter without a highlighted option. */
  const settle = () => {
    if (accepts !== "listed" || samePlainText(value, accepted.text)) return;
    const match = p.options.find((o) => samePlainText(optionText(o), value));
    if (match !== undefined && p.optionEnabled?.(match) !== false) choose(match);
    else p.onValueChange(accepted.text);
  };

  /** Keys of a field that cannot be typed in, as in a <select>. */
  const onSelectKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    e.preventDefault();
    if (e.key === " ") {
      if (expanded) combobox.choose();
      else show();
      return;
    }
    // The next option that starts with this letter.
    const at = highlighted ? ids.indexOf(highlighted) : -1;
    const inOrder = options.map((_, i) => (i + at + 1) % options.length);
    const found = inOrder.find((i) => optionText(options[i]).toLowerCase().startsWith(e.key.toLowerCase()));
    show();
    if (found !== undefined) combobox.active.value = ids[found];
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!expanded) show();
      else if (e.altKey && e.key === "ArrowUp") close();
      else combobox.move(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Enter") {
      if (expanded && combobox.choose()) return e.preventDefault();
      settle();
      if (!p.onSubmit) return;
      e.preventDefault();
      close();
      p.onSubmit();
    } else if (e.key === "Backspace" && !value) {
      p.onRemoveLast?.();
    } else if (isFixed) {
      onSelectKey(e);
    }
  };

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
        value, visualTransformation: p.visualTransformation, inputTransformation: p.inputTransformation, onKeyEvent: p.onKeyEvent,
        autofocus: p.autofocus, maxLength: p.maxLength,
        onValueChange: (text) => {
          p.onValueChange(text);
          combobox.reset();
          open.value = true;
          isTyping.value = true;
        },
        attrs: {
          type: "text", role: "combobox", id: inputId, name: p.name, placeholder: p.placeholder, required: p.required, disabled: !enabled,
          readonly: isFixed || p.readOnly, autocomplete: p.autocomplete ?? "off", ...fieldAria(p, messageId), "aria-labelledby": p.hideLabel ? null : labelId,
          "aria-autocomplete": isFixed ? "none" : "list", "aria-haspopup": "listbox", "aria-expanded": String(expanded),
          "aria-controls": expanded ? listId : null, "aria-activedescendant": expanded ? highlighted : null,
        },
        on: {
          click: () => (open.value && isFixed ? close() : show()),
          blur: () => {
            settle();
            close();
          },
          keydown: onKeyDown,
        },
      });
    });
  }, { inputId, labelId });
  // Always there, because screen readers only announce changes inside an existing role=status.
  Element("span", { modifier: hiddenText, attrs: { role: "status" }, text: expanded ? status ?? "" : "" });

  const presence = rememberPresence(expanded);
  if (!presence) return;
  PopupSurface({
    open: expanded, presence, onDismiss: close, anchor: () => box.current, matchAnchorWidth: true, gap: 4, maxHeight: 320, modifier: listLook,
    // Pressing anywhere in the list must not take the focus away from the text.
    on: { mousedown: (e: MouseEvent) => e.preventDefault() },
  }, () => {
    if (p.loading || !options.length) {
      Element("div", { modifier: note, attrs: { "aria-hidden": "true" } }, () => {
        if (p.loading) CircularProgressIndicator({ size: 18, label: p.loadingText ?? "" });
        if (status) Text(status);
      });
    }
    Element("div", { attrs: { role: "listbox", id: listId, "aria-label": p.label, "aria-multiselectable": multiple ? "true" : null } }, () => {
      options.forEach((option, i) => {
        const id = ids[i];
        const selected = p.isSelected?.(option) ?? false;
        key(id, () => OptionRow({ id, active: id === highlighted, enabled: p.optionEnabled?.(option), selected, onClick: () => choose(option) }, () => {
          if (p.optionContent) p.optionContent(option, query);
          else HighlightedText(optionText(option), { query });
          if (selected) Icon("M5 12.5l4.5 4.5L19 7.5", { size: 18, modifier: Modifier.css({ "margin-inline-start": "auto" }) });
        }));
      });
    });
  });
};
