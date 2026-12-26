import { rememberLocale } from "../../i18n/locale.ts";
import { remember } from "../../runtime/remember.ts";
import type { CalendarOptions } from "../calendar/calendar-options.ts";
import type { CalendarSelection } from "../calendar/calendar-selection.ts";
import { rememberDateLabels } from "../date-labels.ts";
import { dateProblem, type DateLimits } from "../date-limits.ts";
import { formatDate, type DateFormat } from "../format-date.ts";
import { datePartsOf, type LocalDate } from "../local-date.ts";
import { readTypedDate } from "../parse-date.ts";
import { DatePickerState } from "../picker-state.ts";
import { rememberToday } from "../today.ts";
import { PickerField, type PickerFieldBehavior, type PickerFieldScope } from "./picker-field.ts";

/** What a field for a date does, whatever it looks like. */
export interface DateFieldBehavior extends PickerFieldBehavior, DateLimits, Pick<CalendarOptions, "timeZone" | "locale" | "labels"> {
  /** From rememberDatePickerState(). Or keep the date yourself, with `value` and `onValueChange`. */
  state?: DatePickerState;
  /** The date in the field, such as "2026-12-26", or null for an empty one. */
  value?: LocalDate | null;
  /** null for an empty field, and for text that is not a date that can be chosen. See onProblemChange. */
  onValueChange?: (date: LocalDate | null) => void;
  /** How the date is written. It needs a day, a month, and a year, so it can be typed again. The default is "numeric". */
  format?: DateFormat;
  /** The month the calendar opens at while there is no date. */
  initialMonth?: LocalDate;
  /** The day that is marked as today, for apps with a clock of their own. */
  today?: LocalDate;
}
export interface DateFieldScope extends PickerFieldScope<LocalDate> {
  /** For the calendar. null until the clock can be read. */
  today: LocalDate | null;
  /** The month that the calendar begins with. */
  initialMonth: LocalDate | undefined;
}
export interface BasicDateFieldProps extends DateFieldBehavior {
  /** Draws what opens, such as a BasicPopup with a BasicCalendar. It is called all the time, so what opens can also close smoothly. */
  picker?: (field: DateFieldScope) => void;
}

/**
 * A date that can be typed the way people write it, "26/12/2026" or "26 des 2026", or chosen in a picker, without a look. A year of two
 * digits is never later than `max`, so "95" is a birth year when `max` is today.
 *
 *   BasicDateField({
 *     value: date.value, onValueChange: (next) => (date.value = next), labels,
 *     picker: (field) => BasicPopup({ expanded: field.isOpen, onDismissRequest: field.close, label: "Date", anchor: field.anchor }, () => {
 *       BasicCalendar({ label: "Date", labels, selection: rememberDateFieldSelection(field), today: field.today, autofocus: true });
 *     }),
 *   }, (field) => {
 *     BasicPickerInput({ label: "Date" });
 *     BasicButton(field.button, () => BasicText("Open"));
 *     if (field.problem) BasicText(field.problem);
 *   });
 */
export const BasicDateField = (p: BasicDateFieldProps, content: (field: DateFieldScope) => void): void => {
  const own = remember(() => new DatePickerState());
  const state = p.state ?? own;
  const locale = p.locale ?? rememberLocale();
  const labels = rememberDateLabels("BasicDateField", p.labels, ["openCalendar", "problem"]);
  const today = p.today ?? rememberToday(p.timeZone).value;
  const value = p.value === undefined ? state.selectedDate : p.value;
  const { min, max, isSelectable, format = "numeric", initialMonth } = p;
  const long = (date: LocalDate) => formatDate(date, locale, "long");

  PickerField<LocalDate, DateFieldScope>({
    name: p.name, placeholder: p.placeholder, autocomplete: p.autocomplete, inputMode: p.inputMode, autofocus: p.autofocus, required: p.required, enabled: p.enabled, invalid: p.invalid,
    onProblemChange: p.onProblemChange, value, labels, picker: p.picker, scopeOf: (field) => ({ ...field, today, initialMonth }),
    onValueChange: (date) => {
      if (p.value === undefined) state.selectedDate = date;
      p.onValueChange?.(date);
    },
    shown: value ? formatDate(value, locale, format) : "",
    read: (text) => {
      const latestYear = max && Math.min(datePartsOf(max).year, today ? datePartsOf(today).year + 20 : Infinity);
      const typed = readTypedDate(text, locale, { today: today ?? undefined, latestYear });
      return typed && { value: typed.date, isComplete: typed.isComplete };
    },
    problemOf: (date) => dateProblem(date, { min, max, isSelectable }),
    problemText: (problem) => {
      const limit = problem === "too-early" ? min : problem === "too-late" ? max : undefined;
      return labels.problem(problem, limit ? long(limit) : null);
    },
    native: { type: "date", min, max },
    openLabel: value ? `${labels.openCalendar}, ${long(value)}` : labels.openCalendar,
  }, content);
};

/** For the BasicCalendar that a BasicDateField opens: begins at the month of the date each time, and a press on a day closes it. */
export const rememberDateFieldSelection = ({ value, initialMonth, choose }: DateFieldScope): CalendarSelection => {
  const display = remember(() => new DatePickerState({ initialDate: value, initialMonth: value ?? initialMonth }));
  return { display, marks: { selected: value ? [value] : [] }, isMultiple: false, onPick: (date) => choose(date, true) };
};
