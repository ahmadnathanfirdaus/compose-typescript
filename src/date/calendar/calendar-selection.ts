import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import type { DateLimits } from "../date-limits.ts";
import { clipRange, datesIn, extendRange, isSameRange, type CompleteDateRange, type DateRange } from "../date-range.ts";
import type { LocalDate } from "../local-date.ts";
import { DatePickerState, DateRangePickerState, DisplayedMonth } from "../picker-state.ts";
import { rememberToday } from "../today.ts";
import type { CalendarMarks } from "./calendar-math.ts";

/** What is chosen in a calendar, and what a press on a day does. */
export interface CalendarSelection {
  /** Which month the calendar shows. */
  display: DisplayedMonth;
  marks: CalendarMarks;
  /** More than one day can be chosen. */
  isMultiple: boolean;
  /** false for a day that cannot be chosen now, besides the limits of the calendar. */
  canPick?: (date: LocalDate) => boolean;
  onPick: (date: LocalDate) => void;
}

/** Goes to the month of a date that the app has changed. A click never moves the calendar. */
const FollowValue = (display: DisplayedMonth, value: LocalDate | null, picked: { date: LocalDate | null }): void => {
  const before = remember(() => ({ value }));
  DisposableEffect(value, () => {
    if (value !== before.value && value !== picked.date) display.displayedMonth = value;
    before.value = value;
  });
};

export interface DateSelectionOptions {
  /** From rememberDatePickerState(). Or keep the date yourself, with `value` and `onValueChange`. */
  state?: DatePickerState;
  /** The chosen date, or null for none. Without it, the calendar or `state` keeps it. */
  value?: LocalDate | null;
  /** Runs when a day is chosen. */
  onValueChange?: (date: LocalDate) => void;
}
export interface DateSelection extends CalendarSelection {
  value: LocalDate | null;
}
/** One date for a BasicCalendar. */
export const rememberDateSelection = (p: DateSelectionOptions = {}): DateSelection => {
  const own = remember(() => new DatePickerState());
  const state = p.state ?? own;
  const picked = remember(() => ({ date: null as LocalDate | null }));
  const value = p.value === undefined ? state.selectedDate : p.value;
  if (p.value !== undefined) FollowValue(state, p.value, picked);
  return {
    value, display: state, marks: { selected: value ? [value] : [] }, isMultiple: false,
    onPick: (date) => {
      picked.date = date;
      if (p.value === undefined) state.select(date);
      p.onValueChange?.(date);
    },
  };
};

export interface MultipleDateSelectionOptions {
  /** In any order. onValuesChange gives them back with the earliest first. */
  values: readonly LocalDate[];
  onValuesChange: (dates: LocalDate[]) => void;
  /** More than this cannot be chosen. */
  maxCount?: number;
}
/** Several dates for a BasicCalendar. Every press adds one or takes it away. */
export const rememberMultipleDateSelection = ({ values, onValuesChange, maxCount = Infinity }: MultipleDateSelectionOptions): CalendarSelection => {
  const display = remember(() => new DisplayedMonth());
  const isFull = values.length >= maxCount;
  return {
    display, marks: { selected: values }, isMultiple: true,
    canPick: (date) => !isFull || values.includes(date),
    onPick: (date) => {
      // Without a month of its own the calendar would follow the first date that is chosen.
      display.displayedMonth ??= date;
      onValuesChange(values.includes(date) ? values.filter((d) => d !== date) : [...values, date].sort());
    },
  };
};

/** A range people choose often: { label: "This week", rangeOf: (today) => weekAround(today, 1) }. */
export interface DateRangePreset {
  label: string;
  /** Gets the date of today, so it stays right in exported HTML and after midnight. */
  rangeOf: (today: LocalDate) => CompleteDateRange;
}
export interface DateRangeSelectionOptions extends DateLimits {
  /** From rememberDateRangePickerState(). Or keep the range yourself, with `value` and `onValueChange`. */
  state?: DateRangePickerState;
  /** The first and the last day. Both can be null. */
  value?: DateRange;
  /** Runs after both clicks. After the first one `end` is null. */
  onValueChange?: (range: DateRange) => void;
  /** Buttons for ranges that people choose often, such as "This week". */
  presets?: readonly DateRangePreset[];
  /** false when a range cannot go over a day that isSelectable refuses, as for a room that is taken. */
  allowGaps?: boolean;
  /** Decides which day is today. The default is the time zone of the device. */
  timeZone?: string;
  /** The day that is marked as today, for apps with a clock of their own. */
  today?: LocalDate;
}
/** One of the `presets`, to draw as a button. */
export interface DateRangeChoice {
  label: string;
  isChosen: boolean;
  /** false until the date of today is known, and when the range is outside of the limits. */
  enabled: boolean;
  onClick: () => void;
}
export interface DateRangeSelection extends CalendarSelection {
  range: DateRange;
  presets: readonly DateRangeChoice[];
  /** For the calendar, which marks it. */
  today: LocalDate | null;
}
/** A first and a last day for a BasicCalendar, and buttons for ranges that people choose often. */
export const rememberDateRangeSelection = (p: DateRangeSelectionOptions = {}): DateRangeSelection => {
  const { isSelectable, min, max, presets = [] } = p;
  const own = remember(() => new DateRangePickerState());
  const state = p.state ?? own;
  const picked = remember(() => ({ date: null as LocalDate | null }));
  const range = p.value ?? state.selectedRange;
  const today = p.today ?? rememberToday(p.timeZone).value;
  if (p.value) FollowValue(state, p.value.start, picked);
  const change = (next: DateRange) => {
    picked.date = next.start;
    if (!p.value) state.select(next);
    p.onValueChange?.(next);
  };
  const isFree = p.allowGaps === false && isSelectable ? isSelectable : undefined;
  return {
    range, today, display: state, isMultiple: true, marks: { selected: [range.start, range.end].filter((date) => date !== null), range },
    onPick: (date) => {
      // The calendar follows the first day of the range, which must not move it while choosing.
      state.displayedMonth ??= range.start ?? today ?? date;
      change(extendRange(range, date, isFree));
    },
    presets: presets.map(({ label, rangeOf }) => {
      const wanted = today && clipRange(rangeOf(today), min, max);
      return {
        label, isChosen: Boolean(wanted && isSameRange(wanted, range)), enabled: Boolean(wanted && (!isFree || datesIn(wanted).every(isFree))),
        onClick: () => {
          if (!wanted) return;
          change(wanted);
          state.displayedMonth = wanted.start;
        },
      };
    }),
  };
};
