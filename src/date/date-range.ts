import { coerceDateIn, daysBetween, endOfMonth, plusDays, startOfMonth, startOfWeek, type LocalDate, type Weekday } from "./local-date.ts";

/** Both ends belong to it. While someone is choosing, one or both are still missing. */
export interface DateRange {
  start: LocalDate | null;
  end: LocalDate | null;
}
export interface CompleteDateRange {
  start: LocalDate;
  end: LocalDate;
}
export const EMPTY_RANGE: DateRange = { start: null, end: null };

export const isCompleteRange = (range: DateRange): range is CompleteDateRange => range.start !== null && range.end !== null;
export const isInRange = (date: LocalDate, { start, end }: DateRange): boolean => start !== null && end !== null && date >= start && date <= end;
/** Both ends count: from Monday to Friday is five days. */
export const lengthInDays = ({ start, end }: CompleteDateRange): number => daysBetween(start, end) + 1;
export const datesIn = ({ start, end }: CompleteDateRange): LocalDate[] =>
  Array.from({ length: Math.max(0, lengthInDays({ start, end })) }, (_, i) => plusDays(start, i));
export const rangesOverlap = (a: CompleteDateRange, b: CompleteDateRange): boolean => a.start <= b.end && b.start <= a.end;
export const isSameRange = (a: DateRange, b: DateRange): boolean => a.start === b.start && a.end === b.end;

/** The part between `min` and `max`, or null when nothing is left. */
export const clipRange = ({ start, end }: CompleteDateRange, min?: LocalDate | null, max?: LocalDate | null): CompleteDateRange | null => {
  if ((min && end < min) || (max && start > max)) return null;
  return { start: coerceDateIn(start, min, max), end: coerceDateIn(end, min, max) };
};

/** The week a day is in. firstDayOfWeek(locale) knows where it starts. */
export const weekAround = (date: LocalDate, firstDay: Weekday): CompleteDateRange => {
  const start = startOfWeek(date, firstDay);
  return { start, end: plusDays(start, 6) };
};
export const monthAround = (date: LocalDate): CompleteDateRange => ({ start: startOfMonth(date), end: endOfMonth(date) });

/**
 * What a click on a day makes of a range: the first one starts it and the second one ends it. An earlier day, or a
 * day after a finished range, starts again. With `isFree` a range cannot go over a day that is taken.
 */
export const extendRange = (range: DateRange, date: LocalDate, isFree?: (date: LocalDate) => boolean): DateRange => {
  const { start, end } = range;
  if (!start || end || date < start) return { start: date, end: null };
  if (isFree && !datesIn({ start, end: date }).every(isFree)) return { start: date, end: null };
  return { start, end: date };
};
