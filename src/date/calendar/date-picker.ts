import { key } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { Element, type WithModifier } from "../../ui/element.ts";
import type { LocalDate } from "../local-date.ts";
import { DatePickerState, DisplayedMonth } from "../picker-state.ts";
import { Calendar, type CalendarOptions } from "./calendar.ts";

export interface PickerBasics extends CalendarOptions, WithModifier {
  /** What the date is for, e.g. "Birthday". Names the calendar for screen readers. */
  label: string;
  enabled?: boolean;
  /** The day that is marked as today, for apps with a clock of their own. */
  today?: LocalDate;
  /** Takes the focus when the dialog around it opens. */
  autofocus?: boolean;
}

export interface DatePickerProps extends PickerBasics {
  /** From rememberDatePickerState(). Or keep the date yourself, with `value` and `onValueChange`. */
  state?: DatePickerState;
  value?: LocalDate | null;
  onValueChange?: (date: LocalDate) => void;
  /** Sends the date with a form, as "2026-12-26". */
  name?: string;
}

/** A value that is sent along with the form around it. */
export const FormValue = (name: string | undefined, value: string | null): void => {
  if (name) Element("input", { attrs: { type: "hidden", name, value: value ?? "" } });
};

/** Goes to the month of a date that the app has changed. A click never moves the calendar. */
export const FollowValue = (display: DisplayedMonth, value: LocalDate | null, picked: { date: LocalDate | null }): void => {
  const before = remember(() => ({ value }));
  DisposableEffect(value, () => {
    if (value !== before.value && value !== picked.date) display.displayedMonth = value;
    before.value = value;
  });
};

/** A calendar on the page to choose one date from. */
export const DatePicker = (p: DatePickerProps): void => {
  const own = remember(() => new DatePickerState());
  const state = p.state ?? own;
  const picked = remember(() => ({ date: null as LocalDate | null }));
  const value = p.value === undefined ? state.selectedDate : p.value;
  Calendar({
    ...p, component: "DatePicker", display: state, marks: { selected: value ? [value] : [] },
    onPick: (date) => {
      picked.date = date;
      if (p.value === undefined) state.select(date);
      p.onValueChange?.(date);
    },
  });
  if (p.value !== undefined) FollowValue(state, p.value, picked);
  FormValue(p.name, value);
};

export interface MultipleDatePickerProps extends PickerBasics {
  /** In any order. onValuesChange gives them back with the earliest first. */
  values: readonly LocalDate[];
  onValuesChange: (dates: LocalDate[]) => void;
  /** More than this cannot be chosen. */
  maxCount?: number;
  /** Sends every date under this name. */
  name?: string;
}

/** A calendar where every click adds a date or takes it away. */
export const MultipleDatePicker = (p: MultipleDatePickerProps): void => {
  const { values, maxCount = Infinity } = p;
  const display = remember(() => new DisplayedMonth());
  const isFull = values.length >= maxCount;
  Calendar({
    ...p, component: "MultipleDatePicker", display, marks: { selected: values }, isMultiple: true,
    // Read from values rather than state, so it is asked again whenever they change.
    isSelectable: (date) => (!isFull || values.includes(date)) && (p.isSelectable?.(date) ?? true),
    onPick: (date) => {
      // Without a month of its own the calendar would follow the first date that is chosen.
      display.displayedMonth ??= date;
      p.onValuesChange(values.includes(date) ? values.filter((d) => d !== date) : [...values, date].sort());
    },
  });
  if (p.name) for (const date of values) key(date, () => FormValue(p.name, date));
};
