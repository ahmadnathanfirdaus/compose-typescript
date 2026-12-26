import { BasicSearchableSelect, Element, Modifier, type OptionId, type OwnOptionReaders, type SearchableOption, type SingleChoice } from "../../framework.ts";
import { Colors } from "../theme/theme.ts";
import { rememberPickerLook, type PickerLook, type PickerProps } from "./picker-look.ts";

export interface SearchableSelectLook extends PickerLook {}
declare module "../look/customize.ts" {
  interface ComponentLooks { searchableSelect: SearchableSelectLook }
}

export interface SearchableSelectProps<T, Id extends OptionId> extends PickerProps<T, Id>, SingleChoice<T, Id>, SearchableSelectLook {}

export interface SearchableSelect {
  <O extends SearchableOption<any>>(p: SearchableSelectProps<O, O["id"]>): void;
  <T, Id extends OptionId>(p: SearchableSelectProps<T, Id> & OwnOptionReaders<T, Id>): void;
}

/** Text of the closed field. It is quieter while nothing is chosen, unless the field has colors of its own. */
export const fieldText = (text: string, isEmpty: boolean, { colors = {} }: PickerLook): void =>
  Element("span", { modifier: Modifier.color(isEmpty && !colors.content && !colors.container ? Colors.muted : "inherit"), text });

/**
 * A Select for long lists: pressing it opens a search field with the options below it, and on phones a sheet. It works with the id
 * of an option, so two of them can have the same label:
 *
 *   SearchableSelect({ label: "City", value: cityId.value, onValueChange: (id) => (cityId.value = id), options: [{ id: 1, label: "Bandung" }] });
 *
 * For objects of the app, give optionId and optionLabel. For options from a server, see rememberRemoteOptions().
 */
export const SearchableSelect: SearchableSelect = <T, Id extends OptionId>(props: SearchableSelectProps<T, Id>): void => {
  const { p, basic, fieldBox } = rememberPickerLook("searchableSelect", props);
  BasicSearchableSelect<T, Id>({
    ...basic, value: props.value, onValueChange: props.onValueChange, fieldBox,
    // They are there when the options are not of the plain kind, as the types of this function say.
  } as Parameters<typeof BasicSearchableSelect<T, Id>>[0], ({ text, isEmpty }) => fieldText(text, isEmpty, p));
};
