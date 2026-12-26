import { key, Arrangement, Modifier, Column, Row } from "../../../framework.ts";
import { FormValue } from "../../../building-blocks/index.ts";
import { rememberDateRangeSelection, type DateRange, type DateRangeChoice, type DateRangePickerState, type DateRangePreset } from "../../../date/index.ts";
import { ToggleButton } from "../../button/toggle-button.ts";
import { Text } from "../../text/text.ts";
import { Calendar } from "./calendar.ts";
import type { PickerBasics } from "./date-picker.ts";

export interface DateRangePickerProps extends PickerBasics {
  /** From rememberDateRangePickerState(). Or keep the range yourself, with `value` and `onValueChange`. */
  state?: DateRangePickerState;
  value?: DateRange;
  /** Runs after both clicks. After the first one `end` is null. */
  onValueChange?: (range: DateRange) => void;
  /** Two months next to each other, from 768px on. Narrower screens always show one. */
  months?: 1 | 2;
  presets?: readonly DateRangePreset[];
  /** false when a range cannot go over a day that isSelectable refuses, as for a room that is taken. */
  allowGaps?: boolean;
  /** Names for the two dates in a form. */
  startName?: string;
  endName?: string;
}

/** A calendar to choose a first and a last day from. */
export const DateRangePicker = (p: DateRangePickerProps): void => {
  const { state, value, onValueChange, presets, allowGaps, startName, endName, modifier, ...rest } = p;
  const { min, max, isSelectable, timeZone, today } = p;
  const selection = rememberDateRangeSelection({ state, value, onValueChange, presets, allowGaps, min, max, isSelectable, timeZone, today });
  Column({ modifier: Modifier.fillMaxWidth().then(modifier), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    if (selection.presets.length) Presets(p.label, selection.presets, p.enabled !== false);
    Calendar({ ...rest, component: "DateRangePicker", today: selection.today, selection });
  });
  FormValue(startName, selection.range.start);
  FormValue(endName, selection.range.end);
};

const Presets = (label: string, presets: readonly DateRangeChoice[], isOn: boolean): void => {
  Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(8), modifier: Modifier.semantics({ role: "group", label }) }, () => {
    for (const preset of presets) {
      key(preset.label, () => ToggleButton({ checked: preset.isChosen, size: "small", enabled: preset.enabled && isOn, onCheckedChange: preset.onClick }, () => Text(preset.label)));
    }
  });
};
