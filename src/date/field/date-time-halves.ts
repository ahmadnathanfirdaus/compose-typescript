import { rememberLocale } from "../../i18n/locale.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { rememberDateLabels, type DateLabels } from "../date-labels.ts";
import type { DateProblem } from "../date-limits.ts";
import { formatDateTime } from "../format-date.ts";
import type { LocalDate } from "../local-date.ts";
import { dateOf, localDateTime, timeOf, type LocalDateTime } from "../local-date-time.ts";
import type { LocalTime } from "../local-time.ts";
import { possibleInstants, systemTimeZone, timeZoneLabel, toInstant } from "../time-zone.ts";
import { rememberToday } from "../today.ts";

export interface DateTimeHalvesOptions {
  value?: LocalDateTime | null;
  /** null until both the date and the time are there and allowed. */
  onValueChange?: (value: LocalDateTime | null) => void;
  min?: LocalDateTime;
  max?: LocalDateTime;
  hour12?: boolean;
  today?: LocalDate;
  locale?: string;
  labels?: Partial<DateLabels>;
  /**
   * The time zone that is meant. The value has none of its own: make a moment of it with toInstant(value, timeZone).
   * The default is the one of the device. A time that the clock skips there is refused, as "unavailable".
   */
  timeZone?: string;
  /** Gives back the time zone in words. */
  showTimeZone?: boolean;
  /** Only for the two together. Each half says below itself what is wrong with it. */
  onProblemChange?: (problem: DateProblem | null) => void;
}
interface Half<T> {
  value: T | null;
  onValueChange: (value: T | null) => void;
  min: T | undefined;
  max: T | undefined;
}
/** Two fields that make one value. */
export interface DateTimeHalves {
  /** For a field with a date. */
  date: Half<LocalDate>;
  /** For a field with a time. The limits only matter on the first and the last day. */
  time: Half<LocalTime>;
  /** What is wrong with the two together, while each of them is fine, in the words of `problem` in the labels. */
  problem: string | null;
  today: LocalDate | null;
  /** With `showTimeZone`: "WIB (Asia/Jakarta)". null until the time zone is known, so leave room for it. */
  timeZone: string | null;
}

interface Halves {
  date: LocalDate | null;
  time: LocalTime | null;
}
const halvesOf = (value: LocalDateTime | null): Halves => (value ? { date: dateOf(value), time: timeOf(value) } : { date: null, time: null });

export const problemWith = (value: LocalDateTime, { min, max, timeZone }: Pick<DateTimeHalvesOptions, "min" | "max" | "timeZone">): DateProblem | null =>
  min && value < min ? "too-early" : max && value > max ? "too-late" : timeZone && possibleInstants(value, timeZone).kind === "skipped" ? "unavailable" : null;

/** A date and a time next to each other as one value, for a BasicDateField and a BasicTimeField. */
export const rememberDateTimeHalves = (p: DateTimeHalvesOptions): DateTimeHalves => {
  const locale = p.locale ?? rememberLocale();
  const labels = rememberDateLabels("rememberDateTimeHalves", p.labels, ["problem"]);
  const today = p.today ?? rememberToday(p.timeZone).value;
  const own = remember(() => mutableStateOf<LocalDateTime | null>(null));
  const value = p.value === undefined ? own.value : p.value;
  // One half can be there before the other. Once the app has another value than the one these led to, that one counts.
  const filled = remember(() => mutableStateOf<Halves & { value: LocalDateTime | null }>({ date: null, time: null, value: null }));
  const { date, time } = filled.value.value === value ? filled.value : halvesOf(value);

  const { min, max } = p;
  // Known once the page is alive, like today.
  const zone = p.timeZone ?? (p.showTimeZone && today ? systemTimeZone() : undefined);
  const problemOf = (h: Halves) => (h.date && h.time ? problemWith(localDateTime(h.date, h.time), { min, max, timeZone: zone }) : null);
  const change = (half: Partial<Halves>) => {
    const next = { date, time, ...half };
    const problem = problemOf(next);
    const result = next.date && next.time && !problem ? localDateTime(next.date, next.time) : null;
    filled.value = { ...next, value: result };
    if (problem !== problemOf({ date, time })) p.onProblemChange?.(problem);
    if (result === value) return;
    own.value = result;
    p.onValueChange?.(result);
  };

  const problem = problemOf({ date, time });
  const limit = problem === "too-early" ? min : problem === "too-late" ? max : undefined;
  const at = p.showTimeZone && today && zone ? toInstant(localDateTime(date ?? today, time ?? "12:00"), zone) : null;
  return {
    today, timeZone: at && zone ? timeZoneLabel(zone, locale, at) : null,
    problem: problem && labels.problem(problem, limit ? formatDateTime(limit, locale, { hour12: p.hour12 }) : null),
    date: { value: date, onValueChange: (next) => change({ date: next }), min: min && dateOf(min), max: max && dateOf(max) },
    time: {
      value: time, onValueChange: (next) => change({ time: next }),
      min: min && date === dateOf(min) ? timeOf(min) : undefined, max: max && date === dateOf(max) ? timeOf(max) : undefined,
    },
  };
};
