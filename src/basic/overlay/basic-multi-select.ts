import { BasicPicker, type BasicPickerProps, type PickerFieldBox, type PickerFieldState } from "./basic-searchable-select.ts";
import type { OptionId, OwnOptionReaders, SearchableOption } from "./option-source.ts";

/** What several choices have. */
export interface SeveralChoices<T, Id> {
  /** The ids of the choices, in the order in which they were chosen. */
  value: readonly Id[];
  /** The options are those that are known here: an id from a server may still wait for its option. */
  onValueChange: (ids: Id[], options: T[]) => void;
  /** At most this many. The others are off once they are chosen. */
  maxChosen?: number;
}
export interface BasicMultiSelectProps<T, Id extends OptionId> extends BasicPickerProps<T, Id>, SeveralChoices<T, Id> {
  fieldBox?: PickerFieldBox<T, Id>;
}

export interface BasicMultiSelect {
  <O extends SearchableOption<any>>(p: BasicMultiSelectProps<O, O["id"]>, content?: (state: PickerFieldState<O, O["id"]>) => void): void;
  <T, Id extends OptionId>(p: BasicMultiSelectProps<T, Id> & OwnOptionReaders<T, Id>, content?: (state: PickerFieldState<T, Id>) => void): void;
}
/**
 * Several of many options, without a look. The list stays open while people choose. Backspace takes the last one away, on the
 * closed field and in the empty search field. `fieldBox` draws chips next to the button:
 *
 *   fieldBox: (trigger, { chosen, boxModifier }) => Row({ modifier: boxModifier }, () => {
 *     for (const { id, label, remove } of chosen) key(id, () => MyChip(label, remove));
 *     trigger();
 *   }),
 */
export const BasicMultiSelect: BasicMultiSelect = <T, Id extends OptionId>(p: BasicMultiSelectProps<T, Id>, content?: (state: PickerFieldState<T, Id>) => void): void => {
  BasicPicker(p, {
    choice: { multiple: true, chosen: p.value, onChosen: p.onValueChange, max: p.maxChosen },
    text: (chosen, labels) => labels.chosen(chosen.length), fieldBox: p.fieldBox, content,
  });
};
