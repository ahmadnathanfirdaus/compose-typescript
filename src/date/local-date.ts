/**
 * A day on the calendar, without a time and without a time zone: "2026-12-26". It is an ordinary string, so it can be
 * saved, sent, and put in state as it is, and earlier dates are smaller: `a < b` works.
 *
 * A Date is a moment, and which day that is depends on where you are. Birthdays and deadlines are days.
 */
export type LocalDate = `${number}-${number}-${number}`;

export interface DateParts {
  year: number;
  /** 1 is January. */
  month: number;
  day: number;
}
/** 1 is Monday and 7 is Sunday, as in ISO 8601. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const MAX_YEAR = 9999;
const pad = (n: number, length = 2) => String(n).padStart(length, "0");

export const isLeapYear = (year: number): boolean => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
export const daysInMonth = (year: number, month: number): number =>
  month === 2 ? (isLeapYear(year) ? 29 : 28) : month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;

const exists = ({ year, month, day }: DateParts): boolean =>
  Number.isInteger(year) && Number.isInteger(month) && Number.isInteger(day)
  && year >= 1 && year <= MAX_YEAR && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);

const read = (text: string): DateParts | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return null;
  const parts = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return exists(parts) ? parts : null;
};

/** null for a day that does not exist, such as 30 February. */
export const localDateOrNull = (year: number, month: number, day: number): LocalDate | null =>
  exists({ year, month, day }) ? (`${pad(year, 4)}-${pad(month)}-${pad(day)}` as LocalDate) : null;

export const localDate = (year: number, month: number, day: number): LocalDate => {
  const date = localDateOrNull(year, month, day);
  if (!date) throw new RangeError(`There is no day ${day} in month ${month} of the year ${year}.`);
  return date;
};

/** Reads "2026-12-26", and nothing else. For what people type there is parseDate(). */
export const localDateFromIso = (text: string): LocalDate | null => (read(text) ? (text as LocalDate) : null);
export const isLocalDate = (value: unknown): value is LocalDate => typeof value === "string" && read(value) !== null;

export const datePartsOf = (date: LocalDate): DateParts => {
  const parts = read(date);
  if (!parts) throw new RangeError(`"${date}" is not a date. Dates look like "2026-12-26".`);
  return parts;
};

/**
 * Days since 1 January 1970. Counting in days instead of milliseconds is what keeps daylight saving out of this.
 * The year starts in March here, so the leap day comes last. After Howard Hinnant's "days from civil".
 */
export const toEpochDay = (date: LocalDate): number => {
  const { year, month, day } = datePartsOf(date);
  const y = month > 2 ? year : year - 1;
  const era = Math.floor(y / 400);
  const yearOfEra = y - era * 400;
  const dayOfYear = Math.floor((153 * (month > 2 ? month - 3 : month + 9) + 2) / 5) + day - 1;
  return era * 146097 + yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear - 719468;
};
export const fromEpochDay = (epochDay: number): LocalDate => {
  const z = epochDay + 719468;
  const era = Math.floor(z / 146097);
  const dayOfEra = z - era * 146097;
  const yearOfEra = Math.floor((dayOfEra - Math.floor(dayOfEra / 1460) + Math.floor(dayOfEra / 36524) - Math.floor(dayOfEra / 146096)) / 365);
  const dayOfYear = dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const m = Math.floor((5 * dayOfYear + 2) / 153);
  const month = m < 10 ? m + 3 : m - 9;
  return localDate(yearOfEra + era * 400 + (month <= 2 ? 1 : 0), month, dayOfYear - Math.floor((153 * m + 2) / 5) + 1);
};

export const plusDays = (date: LocalDate, days: number): LocalDate => fromEpochDay(toEpochDay(date) + days);
export const plusWeeks = (date: LocalDate, weeks: number): LocalDate => plusDays(date, weeks * 7);
/** The same day of another month, or the last day of that month when it is shorter: 31 January + 1 is 28 February. */
export const plusMonths = (date: LocalDate, months: number): LocalDate => {
  const { year, month, day } = datePartsOf(date);
  const index = year * 12 + month - 1 + months;
  const [y, m] = [Math.floor(index / 12), (index % 12 + 12) % 12 + 1];
  return localDate(y, m, Math.min(day, daysInMonth(y, m)));
};
export const plusYears = (date: LocalDate, years: number): LocalDate => plusMonths(date, years * 12);

export const daysBetween = (from: LocalDate, to: LocalDate): number => toEpochDay(to) - toEpochDay(from);
/** Whole months from one day to another. Negative when `to` is earlier. */
export const monthsBetween = (from: LocalDate, to: LocalDate): number => {
  if (to < from) return -monthsBetween(to, from) || 0;
  const [a, b] = [datePartsOf(from), datePartsOf(to)];
  return (b.year - a.year) * 12 + b.month - a.month - (b.day < a.day ? 1 : 0);
};
/** Whole years, such as an age. Someone born on 29 February gets older on 1 March in other years. */
export const yearsBetween = (from: LocalDate, to: LocalDate): number => Math.trunc(monthsBetween(from, to) / 12) || 0;

export const dayOfWeek = (date: LocalDate): Weekday => ((((toEpochDay(date) + 3) % 7) + 7) % 7 + 1) as Weekday;
export const startOfWeek = (date: LocalDate, firstDay: Weekday): LocalDate => plusDays(date, -((dayOfWeek(date) - firstDay + 7) % 7));
export const startOfMonth = (date: LocalDate): LocalDate => {
  const { year, month } = datePartsOf(date);
  return localDate(year, month, 1);
};
export const endOfMonth = (date: LocalDate): LocalDate => {
  const { year, month } = datePartsOf(date);
  return localDate(year, month, daysInMonth(year, month));
};
/** Week 1 is the week with the first Thursday, as in ISO 8601. The first days of January can belong to the year before. */
export const isoWeekOf = (date: LocalDate): { year: number; week: number } => {
  const thursday = plusDays(date, 4 - dayOfWeek(date));
  const { year } = datePartsOf(thursday);
  return { year, week: Math.floor(daysBetween(localDate(year, 1, 1), thursday) / 7) + 1 };
};

/** The nearest date that is not before `min` and not after `max`. */
export const coerceDateIn = (date: LocalDate, min?: LocalDate | null, max?: LocalDate | null): LocalDate =>
  min && date < min ? min : max && date > max ? max : date;
