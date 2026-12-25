import { localDate, type LocalDate, toEpochDay } from "./local-date.ts";
import { dateOf, fromEpochMinute, toEpochMinute, type LocalDateTime } from "./local-date-time.ts";

/** A moment. Text needs a time zone at the end, as in "2026-12-26T12:30:00Z" or "2026-12-26T19:30:00+07:00". */
export type Instant = Date | number | string;

/**
 * What to do with a time that does not exist or that comes twice, because the clock was changed:
 * - "compatible": a skipped time moves forward by the change (02:30 becomes 03:30), and of two the first counts.
 *   This is what calendars and Date do.
 * - "earlier" and "later" take that one of the two. A skipped time moves back or forward by the change.
 */
export type ClockChangeChoice = "compatible" | "earlier" | "later";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const millisOf = (instant: Instant): number => {
  if (typeof instant === "string" && !/(Z|[+-]\d\d(:?\d\d)?)$/i.test(instant.slice(10))) {
    throw new RangeError(`"${instant}" does not say which time zone it is in. End it with "Z" or an offset such as "+07:00".`);
  }
  const millis = new Date(instant).getTime();
  if (Number.isNaN(millis)) throw new RangeError(`"${instant}" is not a moment.`);
  return millis;
};

const clocks = new Map<string, Intl.DateTimeFormat>();
/** Making one of these is slow, using it is not. */
const clockOf = (timeZone: string): Intl.DateTimeFormat => {
  let clock = clocks.get(timeZone);
  if (!clock) {
    clock = new Intl.DateTimeFormat("en-US", {
      timeZone, calendar: "gregory", numberingSystem: "latn", hourCycle: "h23",
      year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
    });
    clocks.set(timeZone, clock);
  }
  return clock;
};

/** How far the clocks are ahead of UTC at a moment, in ms. Whole minutes today, but not everywhere before 1972. */
const offsetAt = (millis: number, timeZone: string): number => {
  const read: Record<string, number> = {};
  for (const { type, value } of clockOf(timeZone).formatToParts(millis)) read[type] = Number(value);
  const shown = toEpochDay(localDate(read.year, read.month, read.day)) * DAY + ((read.hour * 60 + read.minute) * 60 + read.second) * 1000;
  return shown - Math.floor(millis / 1000) * 1000;
};

/** Reads the clock of the device. Not while composing: exported HTML would show the one of the computer that built it. */
export const systemTimeZone = (): string => new Intl.DateTimeFormat().resolvedOptions().timeZone;

/** What calendars and clocks in that time zone show at a moment: localDateTimeAt("2026-12-26T12:30:00Z", "Asia/Jakarta"). */
export const localDateTimeAt = (instant: Instant, timeZone: string): LocalDateTime => {
  const millis = millisOf(instant);
  return fromEpochMinute(Math.floor((millis + offsetAt(millis, timeZone)) / MINUTE));
};
export const nowIn = (timeZone: string, now: Instant = Date.now()): LocalDateTime => localDateTimeAt(now, timeZone);
export const todayIn = (timeZone: string, now: Instant = Date.now()): LocalDate => dateOf(localDateTimeAt(now, timeZone));

export interface PossibleInstants {
  /** "skipped" when the clock jumped over this time, "repeated" when it showed it twice. */
  kind: "unique" | "skipped" | "repeated";
  /** Both are the same when the time is unique. */
  earlier: Date;
  later: Date;
}
/** Every moment at which the clocks in that time zone show this. To ask people which one they mean, or to refuse it. */
export const possibleInstants = (dateTime: LocalDateTime, timeZone: string): PossibleInstants => {
  const shown = toEpochMinute(dateTime) * MINUTE;
  // No zone is a full day away from UTC, so these two are on either side of a change on this day.
  const [before, after] = [offsetAt(shown - DAY, timeZone), offsetAt(shown + DAY, timeZone)];
  const candidates = [shown - before, shown - after];
  const real = candidates.filter((millis) => millis + offsetAt(millis, timeZone) === shown);
  const kind = !real.length ? "skipped" : real.length === 2 && real[0] !== real[1] ? "repeated" : "unique";
  const found = real.length ? real : candidates;
  return { kind, earlier: new Date(Math.min(...found)), later: new Date(Math.max(...found)) };
};

/** The moment at which clocks in that time zone show this. See ClockChangeChoice for the two days a year that need a choice. */
export const toInstant = (dateTime: LocalDateTime, timeZone: string, choice: ClockChangeChoice = "compatible"): Date => {
  const { kind, earlier, later } = possibleInstants(dateTime, timeZone);
  return choice === "later" || (choice === "compatible" && kind === "skipped") ? later : earlier;
};

/** "2026-12-26T19:30:00+07:00": the moment, and also what the clock showed. For UTC use toInstant(...).toISOString(). */
export const toIsoWithOffset = (dateTime: LocalDateTime, timeZone: string, choice?: ClockChangeChoice): string => {
  const instant = toInstant(dateTime, timeZone, choice);
  const offset = offsetAt(instant.getTime(), timeZone) / MINUTE;
  // Before there were time zones a town could be 7 minutes and 12 seconds ahead. That cannot be written as an offset.
  if (!Number.isInteger(offset)) return instant.toISOString();
  const [hours, minutes] = [Math.floor(Math.abs(offset) / 60), Math.abs(offset) % 60].map((n) => String(n).padStart(2, "0"));
  return `${localDateTimeAt(instant, timeZone)}:00${offset < 0 ? "-" : "+"}${hours}:${minutes}`;
};

/** "WIB (Asia/Jakarta)". The short name can depend on the day, such as CET and CEST. */
export const timeZoneLabel = (timeZone: string, locale: string, at: Instant): string => {
  const city = timeZone.replaceAll("_", " ");
  const name = new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: "short" }).formatToParts(millisOf(at)).find((part) => part.type === "timeZoneName")?.value;
  return name && name !== city ? `${name} (${city})` : city;
};
