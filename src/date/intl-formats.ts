import { toEpochDay, type LocalDate } from "./local-date.ts";
import { minuteOfDay, type LocalTime } from "./local-time.ts";

const formats = new Map<string, Intl.DateTimeFormat>();

/**
 * Always the calendar with January and December, also where the language would pick another one, and always UTC, so the
 * time zone of the computer cannot change a date.
 */
export const plainFormat = (locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => {
  const id = `${locale}|${JSON.stringify(options)}`;
  let format = formats.get(id);
  if (!format) formats.set(id, (format = new Intl.DateTimeFormat(locale, { ...options, calendar: "gregory", timeZone: "UTC" })));
  return format;
};

/** Noon in UTC, only to hand a date to Intl. */
export const asUtc = (date: LocalDate): Date => new Date((toEpochDay(date) + 0.5) * 86_400_000);
export const timeAsUtc = (time: LocalTime): Date => new Date(minuteOfDay(time) * 60_000);

/** Browsers disagree about which space goes before "PM". With one kind, exported HTML and the browser say the same. */
export const plainSpaces = (text: string): string => text.replace(/[\u00a0\u202f\u2009]/g, " ");
