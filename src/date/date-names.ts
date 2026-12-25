import { asUtc, plainFormat, plainSpaces } from "./intl-formats.ts";
import { localDate, plusDays, type Weekday } from "./local-date.ts";

export type NameStyle = "long" | "short" | "narrow";

/** January first. The form for a month on its own, which some languages write differently from the one in a date. */
export const monthNames = (locale: string, style: NameStyle = "long"): string[] =>
  Array.from({ length: 12 }, (_, i) => plainSpaces(plainFormat(locale, { month: style }).format(asUtc(localDate(2024, i + 1, 1)))));

/** Seven names, beginning with `firstDay`. */
export const weekdayNames = (locale: string, style: NameStyle = "long", firstDay: Weekday = 1): string[] =>
  // 1 January 2024 was a Monday.
  Array.from({ length: 7 }, (_, i) => plainFormat(locale, { weekday: style }).format(asUtc(plusDays("2024-01-01", firstDay - 1 + i))));

/** What goes with the hours before and after noon: "AM" and "PM". */
export const dayPeriodNames = (locale: string): [am: string, pm: string] => {
  const format = plainFormat(locale, { hour: "numeric", hour12: true });
  const nameAt = (hour: number) => format.formatToParts(hour * 3_600_000).find((part) => part.type === "dayPeriod")?.value ?? "";
  return [nameAt(9), nameAt(15)];
};

/** Whether people who read that language expect 7:30 PM rather than 19:30. */
export const usesHour12 = (locale: string): boolean => plainFormat(locale, { hour: "numeric" }).resolvedOptions().hour12 === true;
