import { fromEpochDay, localDateFromIso, toEpochDay, type LocalDate } from "./local-date.ts";
import { localTimeFromIso, minuteOfDay, timeOfMinute, type LocalTime } from "./local-time.ts";

/** What a calendar and a clock on the wall show: "2026-12-26T19:30". Which moment that is depends on the time zone: see toInstant(). */
export type LocalDateTime = `${LocalDate}T${LocalTime}`;

export const localDateTime = (date: LocalDate, time: LocalTime): LocalDateTime => `${date}T${time}`;
export const dateOf = (dateTime: LocalDateTime): LocalDate => dateTime.slice(0, 10) as LocalDate;
export const timeOf = (dateTime: LocalDateTime): LocalTime => dateTime.slice(11) as LocalTime;

/** Reads "2026-12-26T19:30". null when there is a time zone in it, because then it is a moment: see localDateTimeAt(). */
export const localDateTimeFromIso = (text: string): LocalDateTime | null => {
  if (text[10] !== "T") return null;
  const [date, time] = [localDateFromIso(text.slice(0, 10)), localTimeFromIso(text.slice(11))];
  return date && time && localDateTime(date, time);
};
export const isLocalDateTime = (value: unknown): value is LocalDateTime => typeof value === "string" && value.length === 16 && localDateTimeFromIso(value) !== null;

const MINUTES = 24 * 60;
/** Minutes since 1970, on a clock that is never changed. */
export const toEpochMinute = (dateTime: LocalDateTime): number => toEpochDay(dateOf(dateTime)) * MINUTES + minuteOfDay(timeOf(dateTime));
export const fromEpochMinute = (minutes: number): LocalDateTime => localDateTime(fromEpochDay(Math.floor(minutes / MINUTES)), timeOfMinute(minutes));

/** Moves the hands of the clock. Over a change of daylight saving that is not the time that passes; add to the Date for that. */
export const plusMinutes = (dateTime: LocalDateTime, minutes: number): LocalDateTime => fromEpochMinute(toEpochMinute(dateTime) + minutes);
export const minutesBetween = (from: LocalDateTime, to: LocalDateTime): number => toEpochMinute(to) - toEpochMinute(from);
