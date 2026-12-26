import { key } from "../../runtime/composer.ts";
import { rememberId } from "../../runtime/remember.ts";
import type { ModifierChain } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import type { ComboboxOption } from "./remember-combobox.ts";

/** What an option can show. */
export interface OptionState {
  /** Highlighted with the arrow keys. The focus stays in the text. */
  isActive: boolean;
  isSelected: boolean;
  isEnabled: boolean;
  /** What was typed, e.g. to mark it. Empty when the list was opened without typing. */
  query: string;
}

export interface OptionLook<T> {
  /** For every option. A function gets the option and its state. */
  optionModifier?: ModifierChain | ((option: T, state: OptionState) => ModifierChain);
  /** Options that follow each other and have the same group get a heading. */
  optionGroup?: (option: T) => string | undefined;
  /** Draws the heading. Its text by default. */
  groupHeading?: (group: string) => void;
}
interface OptionsProps<T> extends OptionLook<T> {
  options: readonly ComboboxOption<T>[];
  query: string;
  content: (option: T, state: OptionState) => void;
}

/** The options of a listbox. They never get the focus themselves. */
export const Options = <T>(p: OptionsProps<T>): void => {
  const groups: { name: string | undefined; options: ComboboxOption<T>[] }[] = [];
  for (const o of p.options) {
    const name = p.optionGroup?.(o.option);
    const last = groups.at(-1);
    if (last && last.name === name) last.options.push(o);
    else groups.push({ name, options: [o] });
  }
  for (const { name, options } of groups) {
    const draw = () => { for (const o of options) key(o.id, () => Option(p, o)); };
    // Filtering changes which option is the first one, so the name alone is the key.
    if (name === undefined) draw();
    else key(`group ${name}`, () => Group(name, p.groupHeading, draw));
  }
};

const Group = (name: string, heading: ((name: string) => void) | undefined, options: () => void): void => {
  const id = rememberId("group");
  Element("div", { attrs: { role: "group", "aria-labelledby": id } }, () => {
    Element("div", { attrs: { id, role: "presentation" } }, () => {
      if (heading) heading(name);
      else Element("span", { text: name });
    });
    options();
  });
};

const Option = <T>({ optionModifier, content, query }: OptionsProps<T>, o: ComboboxOption<T>): void => {
  const { option, isActive, isSelected, isEnabled } = o;
  const state: OptionState = { isActive, isSelected, isEnabled, query };
  Element("div", {
    modifier: typeof optionModifier === "function" ? optionModifier(option, state) : optionModifier,
    attrs: { role: "option", id: o.id, "aria-selected": String(isSelected), "aria-disabled": isEnabled ? null : "true" },
    on: { click: () => { if (isEnabled) o.choose(); } },
  }, () => content(option, state));
};
