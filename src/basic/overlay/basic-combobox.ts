import type { Content } from "../../runtime/composer.ts";
import { rememberElementRef } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import { BasicTextInput, type BasicFieldProps } from "../text/basic-text-field.ts";
import type { DecorationBox, TextFieldState } from "../text/decoration.ts";
import { visuallyHidden } from "../../foundation/announcement.ts";
import type { TextElement } from "../text/text-input.ts";
import { Options, type OptionLook, type OptionState } from "./combobox-list.ts";
import { plain, usePlainCss } from "./plain.ts";
import type { PopupPlacement } from "./popup-position.ts";
import { PopupSurface, type PopupMotion } from "./popup-surface.ts";
import { rememberPresence } from "./presence.ts";
import { rememberCombobox, type ComboboxBehavior } from "./remember-combobox.ts";

export interface ComboboxFieldState extends TextFieldState {
  isExpanded: boolean;
  /** Opens the list, or closes it, for a button next to the text. The focus stays in the text. */
  toggle: () => void;
}

export interface BasicComboboxProps<T> extends ComboboxBehavior<T>, OptionLook<T>, PopupMotion, Pick<PopupPlacement, "side" | "gap">,
  Omit<BasicFieldProps, keyof ComboboxBehavior<unknown>> {
  autocomplete?: string;
  /** Draws what is around the text, such as an arrow or what is chosen. Call `field` where the text belongs. */
  decorationBox?: DecorationBox<ComboboxFieldState>;
  /** For the box with the list. */
  listModifier?: ModifierChain;
  /** Draws what is around the options, such as a title or a button. Call `options` where they belong. */
  listBox?: (options: Content) => void;
  /** Draws the line that shows while loading and when nothing fits. Its text by default. */
  statusContent?: (status: { isLoading: boolean; text: string | undefined }) => void;
  /** In px. A longer list scrolls. */
  maxHeight?: number;
  /** false lets the list be as wide as its options. */
  matchFieldWidth?: boolean;
}

const CONTROLS = "a[href],button,input,select,textarea,label,[tabindex],[role=option],dialog,[popover]";
/** A click on the text, or on what is drawn around it. */
const opensOnClick = (open: () => void, isBox = false): ModifierChain => Modifier.attach<() => void>({
  name: "comboboxClick", key: isBox, value: open,
  setup: (el, read) => {
    const onClick = (e: MouseEvent) => {
      if (!isBox || !(e.target as HTMLElement).closest(CONTROLS)) read()();
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  },
});

/**
 * A text field with a list to choose from, without a look. Arrow keys walk through the list, Enter chooses, and Escape
 * closes it. The text and the choice are apart: `value` is what is in the field, and onSelect() gets the option.
 * What an option looks like is up to you, and may depend on its state:
 *
 *   BasicCombobox({
 *     label: "City", value: text.value, onValueChange: (t) => (text.value = t), options: CITIES, optionText: (c) => c.name,
 *     onSelect: (c) => (cityId.value = c.id), isSelected: (c) => c.id === cityId.value,
 *   }, (city, { isActive }) => Row(() => { Image({ src: city.photo }); BasicText(city.name); }));
 */
export const BasicCombobox = <T>(p: BasicComboboxProps<T>, optionContent?: (option: T, state: OptionState) => void): void => {
  usePlainCss();
  const input = rememberElementRef<TextElement>();
  const combobox = rememberCombobox(p);
  const { expanded, query, status, isFixed } = combobox;
  const { decorationBox, field, optionText = String } = p;
  const label = p.label ?? (field && "label" in field ? field.label : undefined);
  const toggle = () => {
    input.current?.focus({ preventScroll: true });
    if (expanded) combobox.close();
    else combobox.onClick();
  };

  const { isSelected: _, ...fieldProps } = p;
  BasicTextInput({
    ...fieldProps, onValueChange: combobox.onType, readOnly: isFixed || p.readOnly,
    modifier: decorationBox ? opensOnClick(combobox.onClick, true).then(p.modifier) : p.modifier,
    inputModifier: opensOnClick(combobox.onClick).then(p.inputModifier),
    onBlur: () => {
      combobox.onBlur();
      p.onBlur?.();
    },
  }, {
    tag: "input", inputRef: input, attrs: { type: "text", role: "combobox", autocomplete: p.autocomplete ?? "off", ...combobox.attributes }, onKeyDown: combobox.onKeyDown,
  }, decorationBox && ((text, state) => decorationBox(text, { ...state, isExpanded: expanded, toggle })));
  // Always there, because screen readers only announce changes inside an existing role=status.
  Element("span", { modifier: visuallyHidden, attrs: { role: "status" }, text: expanded ? status ?? "" : "" });

  const presence = rememberPresence(expanded);
  if (!presence) return;
  const options = () => Element("div", {
    attrs: { role: "listbox", id: combobox.listId, "aria-label": label, "aria-multiselectable": p.multiple ? "true" : null },
  }, () => Options({
    ...p, options: combobox.options, query,
    content: optionContent ?? ((option) => Element("span", { text: optionText(option) })),
  }));
  PopupSurface({
    open: expanded, presence, onDismiss: combobox.close, anchor: () => input.current?.closest<HTMLElement>("[data-k-decoration]") ?? input.current,
    onlyAnchorKeepsOpen: true, matchAnchorWidth: p.matchFieldWidth ?? true, side: p.side, gap: p.gap, maxHeight: p.maxHeight,
    enter: p.enter, exit: p.exit, animationSpec: p.animationSpec, modifier: plain.then(p.listModifier),
    // What is highlighted or chosen is in view, also far down in a long list.
    onShown: (popup) => {
      const active = input.current?.getAttribute("aria-activedescendant");
      (active ? document.getElementById(active) : popup.querySelector("[role=option][aria-selected=true]"))?.scrollIntoView({ block: "nearest" });
    },
    // Pressing anywhere in the list must not take the focus away from the text.
    on: { mousedown: (e: MouseEvent) => e.preventDefault() },
  }, () => {
    if (p.loading || !combobox.options.length) {
      // It is read aloud from the status above.
      Element("div", { attrs: { "aria-hidden": "true" } }, () => {
        if (p.statusContent) p.statusContent({ isLoading: Boolean(p.loading), text: status });
        else Element("span", { text: status ?? "" });
      });
    }
    if (p.listBox) p.listBox(options);
    else options();
  });
};
