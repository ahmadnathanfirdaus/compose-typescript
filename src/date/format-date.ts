import { usesHour12 } from "./date-names.ts";
import type { CompleteDateRange } from "./date-range.ts";
import { asUtc, plainFormat, plainSpaces, timeAsUtc } from "./intl-formats.ts";
import type { LocalDate } from "./local-date.ts";
import { dateOf, timeOf, toEpochMinute, type LocalDateTime } from "./local-date-time.ts";
import type { LocalTime } from "./local-time.ts";

export interface DateFormatParts {
  weekday?: "long" | "short" | "narrow";
  day?: "numeric" | "2-digit";
  month?: "numeric" | "2-digit" | "long" | "short" | "narrow";
  year?: "numeric" | "2-digit";
}
/** In English: "Saturday, December 26, 2026", "December 26, 2026", "Dec 26, 2026", and "12/26/2026". */
export type DateFormat = "full" | "long" | "medium" | "numeric" | DateFormatParts;

const NAMED: Record<Exclude<DateFormat, object>, DateFormatParts> = {
  full: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  long: { day: "numeric", month: "long", year: "numeric" },
  medium: { day: "numeric", month: "short", year: "numeric" },
  numeric: { day: "2-digit", month: "2-digit", year: "numeric" },
};
const partsOf = (format: DateFormat): DateFormatParts => (typeof format === "string" ? NAMED[format] : format);

/** The same text on every computer, whatever its time zone is. */
export const formatDate = (date: LocalDate, locale: string, format: DateFormat = "long"): string =>
  plainSpaces(plainFormat(locale, partsOf(format)).format(asUtc(date)));

/** Leaves out what both ends share: "26 – 28 December 2026". */
export const formatDateRange = ({ start, end }: CompleteDateRange, locale: string, format: DateFormat = "long"): string =>
  plainSpaces(plainFormat(locale, partsOf(format)).formatRange(asUtc(start), asUtc(end)));

export interface TimeFormat {
  /** true for 7:30 PM, false for 19:30. The default is what the language uses. */
  hour12?: boolean;
}
const clockOptions = (locale: string, { hour12 = usesHour12(locale) }: TimeFormat): Intl.DateTimeFormatOptions =>
  // Not hour12: false, which makes some browsers write midnight as 24:00.
  (hour12 ? { hour: "numeric", minute: "2-digit", hour12 } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const formatTime = (time: LocalTime, locale: string, format: TimeFormat = {}): string =>
  plainSpaces(plainFormat(locale, clockOptions(locale, format)).format(timeAsUtc(time)));

export interface DateTimeFormat extends TimeFormat {
  date?: DateFormat;
}
export const formatDateTime = (dateTime: LocalDateTime, locale: string, { date = "long", ...time }: DateTimeFormat = {}): string =>
  plainSpaces(plainFormat(locale, { ...partsOf(date), ...clockOptions(locale, time) }).format(toEpochMinute(dateTime) * 60_000));

/** "Sat, Dec 26, 7:00 – 9:30 PM". The day is only repeated when the end is on another one. */
export const formatDateTimeRange = (start: LocalDateTime, end: LocalDateTime, locale: string, { date = "long", ...time }: DateTimeFormat = {}): string =>
  dateOf(start) === dateOf(end) && timeOf(start) === timeOf(end)
    ? formatDateTime(start, locale, { date, ...time })
    : plainSpaces(plainFormat(locale, { ...partsOf(date), ...clockOptions(locale, time) }).formatRange(toEpochMinute(start) * 60_000, toEpochMinute(end) * 60_000));
