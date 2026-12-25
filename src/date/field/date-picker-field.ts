import { remember } from "../../runtime/remember.ts";
import { LocalLocale } from "../../i18n/locale.ts";
import { Modifier } from "../../style/modifier.ts";
import { Calendar, type CalendarOptions } from "../calendar/calendar.ts";
import { dateProblem } from "../date-limits.ts";
import { formatDate, type DateFormat } from "../format-date.ts";
import { rememberDateLabels } from "../labels.ts";
import { datePartsOf, type LocalDate } from "../local-date.ts";
import { readTypedDate } from "../parse-date.ts";
import { DatePickerState } from "../picker-state.ts";
import { rememberToday } from "../today.ts";
import { PickerField, type Choose, type PickerFieldOptions } from "./picker-field.ts";

export interface DatePickerFieldProps extends PickerFieldOptions, CalendarOptions {
  /** From rememberDatePickerState(). Or keep the date yourself, with `value` and `onValueChange`. */
  state?: DatePickerState;
  value?: LocalDate | null;
  /** null for an empty field, and for text that is not a date that can be chosen. See onProblemChange. */
  onValueChange?: (date: LocalDate | null) => void;
  /** How the date is written. It needs a day, a month, and a year, so it can be typed again. The default is "numeric". */
  format?: DateFormat;
  /** The month the calendar opens at while there is no date. */
  initialMonth?: LocalDate;
  today?: LocalDate;
}

const CALENDAR_ICON = ["M4 6h16v15H4z", "M4 11h16", "M8 3v5", "M16 3v5"];
/** The popup is as wide as its content, so the calendar needs a width of its own. */
const inPopup = Modifier.width("min(328px, calc(100vw - 42px))");

/**
 * A date that can be typed the way people write it, "26/12/2026" or "26 des 2026", or chosen in a calendar. That opens
 * next to the field, and on phones from the bottom. A year of two digits is never later than `max`, so "95" is a birth
 * year when `max` is today.
 */
export const DatePickerField = (p: DatePickerFieldProps): void => {
  const own = remember(() => new DatePickerState());
  const state = p.state ?? own;
  const locale = p.locale ?? LocalLocale.current;
  const labels = rememberDateLabels("DatePickerField", p.labels, ["openCalendar", "problem"]);
  const today = p.today ?? rememberToday(p.timeZone).value;
  const value = p.value === undefined ? state.selectedDate : p.value;
  const { min, max, isSelectable, format = "numeric" } = p;
  const long = (date: LocalDate) => formatDate(date, locale, "long");

  PickerField<LocalDate>({
    ...p, value,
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
    icon: CALENDAR_ICON,
    openLabel: value ? `${labels.openCalendar}, ${long(value)}` : labels.openCalendar,
  }, (choose) => PopupCalendar({ ...p, value, today }, choose));
};

/** Begins at the month of the date each time it opens. */
const PopupCalendar = (p: Omit<DatePickerFieldProps, "value" | "today"> & { value: LocalDate | null; today: LocalDate | null }, choose: Choose<LocalDate>): void => {
  const display = remember(() => new DatePickerState({ initialDate: p.value, initialMonth: p.value ?? p.initialMonth }));
  Calendar({
    ...p, modifier: inPopup, component: "DatePickerField", display, marks: { selected: p.value ? [p.value] : [] }, autofocus: true,
    onPick: (date) => choose(date, true),
  });
};
