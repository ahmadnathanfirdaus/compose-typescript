import { rememberLocale } from "../../i18n/locale.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import type { CalendarOptions } from "../calendar/calendar-options.ts";
import { rememberDateLabels } from "../date-labels.ts";
import { dateProblem, timeProblem, type DateLimits, type DateProblem } from "../date-limits.ts";
import { formatDateTime, type DateFormat } from "../format-date.ts";
import { datePartsOf, type LocalDate } from "../local-date.ts";
import { dateOf, localDateTime, timeOf, type LocalDateTime } from "../local-date-time.ts";
import { readTypedDate, type ParseDateOptions } from "../parse-date.ts";
import { readTypedTime } from "../parse-time.ts";
import { rememberToday } from "../today.ts";
import { enterCloses, type TimeFieldScope } from "./basic-time-field.ts";
import { problemWith } from "./date-time-halves.ts";
import { PickerField, type PickerFieldBehavior, type PickerFieldScope } from "./picker-field.ts";

/** What a field for a date with a time does, whatever it looks like. */
export interface DateTimeFieldBehavior extends PickerFieldBehavior, Pick<DateLimits, "isSelectable">, Pick<CalendarOptions, "timeZone" | "locale" | "labels"> {
  /** Without it, the field keeps the value itself. */
  value?: LocalDateTime | null;
  /** null for an empty field, and for text that is not a date with a time that can be chosen. See onProblemChange. */
  onValueChange?: (value: LocalDateTime | null) => void;
  /** The first moment that can be chosen, such as "2026-12-26T09:00". */
  min?: LocalDateTime;
  /** The last one. */
  max?: LocalDateTime;
  /** Only minutes that are a multiple of this, such as 15. */
  minuteStep?: number;
  /** true for 7:30 PM, false for 19:30. The default is what the language uses. */
  hour12?: boolean;
  /** How the date is written. It needs a day, a month, and a year, so it can be typed again. The default is "numeric". */
  format?: DateFormat;
  /** The day that is marked as today, for apps with a clock of their own. */
  today?: LocalDate;
}
export interface DateTimeFieldScope extends PickerFieldScope<LocalDateTime>, Pick<TimeFieldScope, "enterCloses"> {
  /** For the calendar. null until the clock can be read. */
  today: LocalDate | null;
}
export interface BasicDateTimeFieldProps extends DateTimeFieldBehavior {
  /** Draws what opens. It is called all the time, so what opens can also close smoothly. */
  picker?: (field: DateTimeFieldScope) => void;
}

interface TypedDateTime {
  value: LocalDateTime;
  isComplete: boolean;
}
/** Finds out where the date ends. As much as possible belongs to it, because the time is what people write last. */
export const readTypedDateTime = (text: string, locale: string, options?: ParseDateOptions): TypedDateTime | null => {
  // Without a time it would take the year for one.
  if (readTypedDate(text, locale, options)?.isComplete) return null;
  for (const { index, 0: gap } of [...text.matchAll(/[\s,]+|(?<=\d)T(?=\d)/g)].reverse()) {
    const date = readTypedDate(text.slice(0, index), locale, options);
    const time = date && readTypedTime(text.slice(index + gap.length), locale);
    if (time) return { value: localDateTime(date.date, time.time), isComplete: date.isComplete && time.isComplete };
  }
  return null;
};

/**
 * A date with a time in one field, "12/26/2026, 7:30 PM", without a look. It is used like BasicDateField. In the picker,
 * rememberDateTimeHalves() makes one value out of what a BasicCalendar and a BasicTimePicker choose:
 *
 *   const { date, time } = rememberDateTimeHalves({ value: field.value, onValueChange: (value) => field.choose(value) });
 *
 * For two fields next to each other, take a BasicDateField and a BasicTimeField.
 */
export const BasicDateTimeField = (p: BasicDateTimeFieldProps, content: (field: DateTimeFieldScope) => void): void => {
  const own = remember(() => mutableStateOf<LocalDateTime | null>(null));
  const locale = p.locale ?? rememberLocale();
  const labels = rememberDateLabels("BasicDateTimeField", p.labels, ["openCalendar", "problem"]);
  const today = p.today ?? rememberToday(p.timeZone).value;
  const value = p.value === undefined ? own.value : p.value;
  const { min, max, minuteStep, hour12, format = "numeric", timeZone, isSelectable } = p;
  const long = (at: LocalDateTime) => formatDateTime(at, locale, { hour12 });

  PickerField<LocalDateTime, DateTimeFieldScope>({
    name: p.name, placeholder: p.placeholder, autocomplete: p.autocomplete, inputMode: p.inputMode, autofocus: p.autofocus, required: p.required, enabled: p.enabled, invalid: p.invalid,
    onProblemChange: p.onProblemChange, value, labels, picker: p.picker, scopeOf: (field) => ({ ...field, today, enterCloses: enterCloses(field) }),
    onValueChange: (next) => {
      own.value = next;
      p.onValueChange?.(next);
    },
    shown: value ? formatDateTime(value, locale, { date: format, hour12 }) : "",
    read: (text) => readTypedDateTime(text, locale, { today: today ?? undefined, latestYear: max && Math.min(datePartsOf(dateOf(max)).year, today ? datePartsOf(today).year + 20 : Infinity) }),
    problemOf: (at): DateProblem | null => problemWith(at, { min, max, timeZone }) ?? dateProblem(dateOf(at), { isSelectable }) ?? timeProblem(timeOf(at), { minuteStep }),
    problemText: (problem) => {
      const limit = problem === "too-early" ? min : problem === "too-late" ? max : undefined;
      return labels.problem(problem, limit ? long(limit) : null);
    },
    native: { type: "datetime-local", min, max, step: minuteStep && minuteStep * 60 },
    openLabel: value ? `${labels.openCalendar}, ${long(value)}` : labels.openCalendar,
  }, content);
};
