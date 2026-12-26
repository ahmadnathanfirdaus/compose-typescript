import { compositionLocalOf } from "../runtime/composition-local.ts";
import type { DateProblem } from "./date-limits.ts";

/**
 * Words of the date and time pickers. The names of months and days come from the browser; these cannot.
 * A component only needs the ones it shows, and says which are missing.
 */
export interface DateLabels {
  previousMonth: string;
  nextMonth: string;
  /** Read after the name of the month on the button above the calendar, e.g. "Choose month and year". */
  chooseMonth: string;
  /** Names of the lists of years and months. */
  year: string;
  month: string;
  /** Read before a week number. */
  week: string;
  /** Read after the first and the last day of a range. */
  rangeStart: string;
  rangeEnd: string;

  /** The button in a date field. The date that is chosen is read after it. */
  openCalendar: string;
  /** The button in a time field. */
  openClock: string;
  confirm: string;
  cancel: string;

  hours: string;
  minutes: string;
  /** Name of the choice between AM and PM. */
  dayPeriod: string;
  /** Buttons that switch between typing and the dial. */
  useKeyboard: string;
  useDial: string;

  /** The two halves of a field for a date and a time. */
  date: string;
  time: string;
  /** The error below a field. `limit` is the first or last date or time that is allowed, written out, when that is the problem. */
  problem: (problem: DateProblem, limit: string | null) => string;
}

/**
 * Words for every picker below it, so they are given once per language:
 *
 *   CompositionLocalProvider([LocalDateLabels.provides({ previousMonth: stringResource("previous_month"), ... })], content);
 */
export const LocalDateLabels = compositionLocalOf<Partial<DateLabels>>(() => ({}));

/** Words given to one component go before those of the app. */
export const rememberDateLabels = (component: string, own: Partial<DateLabels> | undefined, required: (keyof DateLabels)[]): DateLabels => {
  const labels = { ...LocalDateLabels.current, ...own };
  const missing = required.filter((name) => labels[name] === undefined);
  if (missing.length && import.meta.env.DEV) {
    throw new Error(`${component} needs the labels ${missing.join(", ")}. Pass them in labels, or for the whole app through LocalDateLabels.`);
  }
  return labels as DateLabels;
};
