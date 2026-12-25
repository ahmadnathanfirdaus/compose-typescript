import { key } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import { Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Button } from "../../ui/button/button.ts";
import { Column, Row } from "../../ui/layout/flex.ts";
import { Text } from "../../ui/text/text.ts";
import { clipRange, datesIn, extendRange, isSameRange, type CompleteDateRange, type DateRange } from "../date-range.ts";
import type { LocalDate } from "../local-date.ts";
import { DateRangePickerState } from "../picker-state.ts";
import { rememberToday } from "../today.ts";
import { Calendar } from "./calendar.ts";
import { FollowValue, FormValue, type PickerBasics } from "./date-picker.ts";

/** A range people choose often: { label: "This week", rangeOf: (today) => weekAround(today, 1) }. */
export interface DateRangePreset {
  label: string;
  /** Gets the date of today, so it stays right in exported HTML and after midnight. */
  rangeOf: (today: LocalDate) => CompleteDateRange;
}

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
  const own = remember(() => new DateRangePickerState());
  const state = p.state ?? own;
  const picked = remember(() => ({ date: null as LocalDate | null }));
  const range = p.value ?? state.selectedRange;
  const today = p.today ?? rememberToday(p.timeZone).value;
  const change = (next: DateRange) => {
    picked.date = next.start;
    if (!p.value) state.select(next);
    p.onValueChange?.(next);
  };
  const { isSelectable } = p;
  const isFree = p.allowGaps === false && isSelectable ? isSelectable : undefined;

  Column({ modifier: Modifier.fillMaxWidth().then(p.modifier), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    if (p.presets?.length) {
      Presets({
        ...p, presets: p.presets, today, range, isFree,
        onPick: (next) => {
          change(next);
          state.displayedMonth = next.start;
        },
      });
    }
    Calendar({
      ...p, modifier: undefined, component: "DateRangePicker", today, display: state, monthCount: p.months, isMultiple: true,
      marks: { selected: [range.start, range.end].filter((date) => date !== null), range },
      onPick: (date) => {
        // The calendar follows the first day of the range, which must not move it while choosing.
        state.displayedMonth ??= range.start ?? today ?? date;
        change(extendRange(range, date, isFree));
      },
    });
  });
  if (p.value) FollowValue(state, p.value.start, picked);
  FormValue(p.startName, range.start);
  FormValue(p.endName, range.end);
};

interface PresetsProps {
  label: string;
  presets: readonly DateRangePreset[];
  today: LocalDate | null;
  range: DateRange;
  min?: LocalDate;
  max?: LocalDate;
  enabled?: boolean;
  isFree?: (date: LocalDate) => boolean;
  onPick: (range: CompleteDateRange) => void;
}
const Presets = (p: PresetsProps): void => {
  Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(8), modifier: Modifier.semantics({ role: "group", label: p.label }) }, () => {
    for (const { label, rangeOf } of p.presets) {
      key(label, () => {
        const wanted = p.today && clipRange(rangeOf(p.today), p.min, p.max);
        const fits = wanted && (!p.isFree || datesIn(wanted).every(p.isFree));
        const isOn = Boolean(wanted && isSameRange(wanted, p.range));
        Button({
          variant: isOn ? "tonal" : "outlined", size: "small", enabled: Boolean(fits) && p.enabled !== false,
          modifier: Modifier.attr("aria-pressed", String(isOn)), onClick: () => { if (wanted) p.onPick(wanted); },
        }, () => Text(label));
      });
    }
  });
};
