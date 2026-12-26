import type { WithModifier } from "../../foundation/element.ts";
import { Element } from "../../foundation/element.ts";
import type { Content } from "../../runtime/composer.ts";
import type { ModifierChain } from "../../style/modifier.ts";
import type { Field, FieldIds } from "../text/field-parts.ts";
import type { OptionId, OwnOptionReaders, SearchableOption } from "./option-source.ts";
import type { OptionContent } from "./picker-list.ts";
import { PickerPanel, type PickerPanelLook } from "./picker-panel.ts";
import { pickerBox, PickerTrigger } from "./picker-trigger.ts";
import { rememberPicker, type ChosenOption, type PickerBehavior, type PickerChoice } from "./remember-picker.ts";
import type { SelectLabels } from "./select-labels.ts";

/** What a field with a list to search in has, for one choice or several. */
export interface BasicPickerProps<T, Id extends OptionId> extends PickerBehavior<T, Id>, PickerPanelLook<T>, WithModifier {
  /** From rememberField(): connects the label and the message. */
  field?: Field | FieldIds;
  /** Follows `field` by default. */
  invalid?: boolean;
  required?: boolean;
  /** Forms send the id under this name. Several ids are several entries. */
  name?: string;
  /** Draws an option. By default its label and its description. */
  optionContent?: OptionContent<T>;
  /** Shows while nothing is chosen. */
  placeholder?: string;
}

/** What the closed field can show. */
export interface PickerFieldState<T, Id> {
  chosen: readonly ChosenOption<T, Id>[];
  /** The label of the choice, or the placeholder. */
  text: string;
  isEmpty: boolean;
  isExpanded: boolean;
  isEnabled: boolean;
  isInvalid: boolean;
  /** For the box around the trigger: a press anywhere in it opens the list, which then lies next to the box. */
  boxModifier: ModifierChain;
  clear: () => void;
  labels: SelectLabels;
}
/** Draws what is around the closed control, such as chips or an arrow. Call `trigger` where the control belongs. */
export type PickerFieldBox<T, Id> = (trigger: Content, state: PickerFieldState<T, Id>) => void;

interface PickerParts<T, Id extends OptionId> {
  choice: PickerChoice<T, Id>;
  text: (chosen: readonly ChosenOption<T, Id>[], labels: SelectLabels) => string;
  fieldBox?: PickerFieldBox<T, Id>;
  content?: (state: PickerFieldState<T, Id>) => void;
}

/** Internal: BasicSearchableSelect and BasicMultiSelect. */
export const BasicPicker = <T, Id extends OptionId>(p: BasicPickerProps<T, Id>, parts: PickerParts<T, Id>): void => {
  const picker = rememberPicker(p, parts.choice);
  const { chosen, labels } = picker;
  const isInvalid = p.invalid ?? (p.field !== undefined && "isInvalid" in p.field && p.field.isInvalid);
  const state: PickerFieldState<T, Id> = {
    chosen, text: chosen.length ? parts.text(chosen, labels) : p.placeholder ?? "", isEmpty: !chosen.length, isExpanded: picker.isOpen, isEnabled: p.enabled !== false, isInvalid,
    boxModifier: pickerBox(picker), clear: picker.clear, labels,
  };
  const trigger = () => PickerTrigger(picker, {
    label: p.label, field: p.field, invalid: isInvalid, required: p.required, enabled: p.enabled, readOnly: p.readOnly, name: p.name, modifier: p.modifier,
  }, () => {
    if (parts.content) parts.content(state);
    else Element("span", { text: state.text });
  });
  if (parts.fieldBox) parts.fieldBox(trigger, state);
  else trigger();

  const { optionLabel, optionDescription } = picker.read;
  PickerPanel({
    picker, look: p, label: p.label, loading: Boolean(p.loading), content: p.optionContent ?? ((option) => {
      Element("span", { text: optionLabel(option) });
      const more = optionDescription(option);
      if (more) Element("div", { text: more });
    }),
  });
};

/** What only one choice has. */
export interface SingleChoice<T, Id> {
  /** The id of the choice, null for none. */
  value: Id | null;
  /** Both are null when the choice was taken away, which needs `clearable`. */
  onValueChange: (id: Id | null, option: T | null) => void;
}
export interface BasicSearchableSelectProps<T, Id extends OptionId> extends BasicPickerProps<T, Id>, SingleChoice<T, Id> {
  fieldBox?: PickerFieldBox<T, Id>;
}

export interface BasicSearchableSelect {
  <O extends SearchableOption<any>>(p: BasicSearchableSelectProps<O, O["id"]>, content?: (state: PickerFieldState<O, O["id"]>) => void): void;
  <T, Id extends OptionId>(p: BasicSearchableSelectProps<T, Id> & OwnOptionReaders<T, Id>, content?: (state: PickerFieldState<T, Id>) => void): void;
}
/**
 * One of many options, without a look: a button that opens a search field and a list. It knows the choice by its id, so two
 * options can have the same label. The content draws what the button shows:
 *
 *   BasicSearchableSelect({ label: "City", value: cityId.value, onValueChange: (id) => (cityId.value = id), options: CITIES },
 *     ({ text }) => BasicText(text));
 */
export const BasicSearchableSelect: BasicSearchableSelect = <T, Id extends OptionId>(p: BasicSearchableSelectProps<T, Id>, content?: (state: PickerFieldState<T, Id>) => void): void => {
  const { value, onValueChange } = p;
  BasicPicker(p, {
    choice: { multiple: false, chosen: value === null ? [] : [value], onChosen: ([id = null], [option = null]) => onValueChange(id, option) },
    text: ([choice]) => choice.label, fieldBox: p.fieldBox, content,
  });
};
