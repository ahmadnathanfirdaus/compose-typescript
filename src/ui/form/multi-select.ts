import { BasicMultiSelect, Element, visuallyHidden, type OptionId, type OwnOptionReaders, type SearchableOption, type SeveralChoices } from "../../framework.ts";
import { rememberPickerLook, type PickerLook, type PickerProps, type SeveralLook } from "./picker-look.ts";
import { fieldText } from "./searchable-select.ts";

export interface MultiSelectLook extends PickerLook {}
declare module "../look/customize.ts" {
  interface ComponentLooks { multiSelect: MultiSelectLook }
}

export interface MultiSelectProps<T, Id extends OptionId> extends PickerProps<T, Id>, SeveralChoices<T, Id>, SeveralLook, MultiSelectLook {}

export interface MultiSelect {
  <O extends SearchableOption<any>>(p: MultiSelectProps<O, O["id"]>): void;
  <T, Id extends OptionId>(p: MultiSelectProps<T, Id> & OwnOptionReaders<T, Id>): void;
}

/**
 * Several choices out of a list to search in. They show as chips in the field, or as a number with `summary: "count"`. The list stays
 * open while people choose, and Backspace takes the last one away:
 *
 *   MultiSelect({ label: "Skills", value: skills.value, onValueChange: (ids) => (skills.value = ids), options: SKILLS, maxChosen: 5 });
 */
export const MultiSelect: MultiSelect = <T, Id extends OptionId>(props: MultiSelectProps<T, Id>): void => {
  const { summary = "chips", maxChips, showChooseAll } = props;
  const { p, basic, fieldBox } = rememberPickerLook("multiSelect", props, { summary, maxChips, showChooseAll });
  BasicMultiSelect<T, Id>({
    ...basic, value: props.value, onValueChange: props.onValueChange, maxChosen: props.maxChosen, fieldBox,
    // They are there when the options are not of the plain kind, as the types of this function say.
  } as Parameters<typeof BasicMultiSelect<T, Id>>[0], ({ text, isEmpty }) => {
    // The chips show the choices, and this says how many there are.
    if (summary === "chips" && !isEmpty) Element("span", { modifier: visuallyHidden, text });
    else fieldText(text, isEmpty, p);
  });
};
