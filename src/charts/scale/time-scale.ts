import { datePartsOf, fromEpochDay, localDate, toEpochDay, type LocalDate } from "../../date/local-date.ts";
import { dateOf, fromEpochMinute, isLocalDateTime, toEpochMinute, type LocalDateTime } from "../../date/local-date-time.ts";
import { niceStep } from "./linear-scale.ts";
import { levelOf, type ChartScale, type ChartTick } from "./chart-scale.ts";

/** A day or a time of day, without a time zone. For a moment, say first where: localDateTimeAt(moment, "Asia/Tokyo"). */
export type ChartTime = LocalDate | LocalDateTime;

const DAY = 24 * 60;
export const minutesOf = (time: ChartTime): number => (isLocalDateTime(time) ? toEpochMinute(time) : toEpochDay(time as LocalDate) * DAY);

export interface TimeStep {
  unit: "minute" | "day" | "month" | "year";
  size: number;
}
const step = (unit: TimeStep["unit"], minutes: number, ...sizes: number[]) => sizes.map((size) => ({ unit, size, minutes: size * minutes }));
const STEPS = [
  ...step("minute", 1, 1, 5, 10, 15, 30, 60, 180, 360, 720), ...step("day", DAY, 1, 2, 7), ...step("month", 30.4 * DAY, 1, 3, 6),
];
const YEAR = 365.25 * DAY;
/** The smallest step that does not make more ticks than asked for. */
export const timeStepFor = (span: number, count: number): TimeStep =>
  STEPS.find(({ minutes }) => span / minutes <= count) ?? { unit: "year", size: Math.max(1, niceStep(span / YEAR, count)) };

/** Monday, 5 January 1970. Weeks begin on Mondays. */
const FIRST_MONDAY = 4;
/** Numbers the ticks of a step through all time, and says when each is. Months and years are not equally long. */
const placesOf = ({ unit, size }: TimeStep): { before: (minute: number) => number; at: (n: number) => number } => {
  if (unit === "minute") return { before: (m) => Math.floor(m / size), at: (n) => n * size };
  const shift = size === 7 ? FIRST_MONDAY : 0;
  if (unit === "day") return { before: (m) => Math.floor((m / DAY - shift) / size), at: (n) => (n * size + shift) * DAY };
  const months = unit === "year" ? size * 12 : size;
  return {
    before: (m) => { const { year, month } = datePartsOf(fromEpochDay(Math.floor(m / DAY))); return Math.floor((year * 12 + month - 1) / months); },
    at: (n) => { const month = n * months; return toEpochDay(localDate(Math.min(9999, Math.max(1, Math.floor(month / 12))), (month % 12) + 1, 1)) * DAY; },
  };
};

/** Of months, the quarters stay longest, then the half years, and then January. */
const levelIn = ({ unit, size }: TimeStep, n: number): number => {
  if (unit !== "month") return levelOf(n);
  const month = n * size;
  return month % 12 === 0 ? 3 + levelOf(month / 12) : month % 6 === 0 ? 2 : month % 3 === 0 ? 1 : 0;
};

export interface TimeScaleOptions {
  domain: readonly [from: ChartTime, to: ChartTime];
}
/** Days and times at their real distance, so a missing week leaves room for a week. Nothing in it depends on a time zone. */
export const timeScale = ({ domain: [from, to] }: TimeScaleOptions): ChartScale<ChartTime> => {
  const [min, max] = [minutesOf(from), minutesOf(to)];
  const place = (minute: number) => (max === min ? 0.5 : (minute - min) / (max - min));
  /** A day stays a day. Only a clock makes a time of it. */
  const hasTime = isLocalDateTime(from) || isLocalDateTime(to);
  const timeAt = (minute: number): ChartTime => { const time = fromEpochMinute(Math.round(minute)); return hasTime ? time : dateOf(time); };
  return {
    kind: "time", bandwidth: 0,
    positionOf: (value) => place(minutesOf(value)),
    valueAt: (position) => timeAt(min + (max - min) * position),
    ticks(count = 6) {
      if (max === min) return [{ value: from, position: 0.5, level: Infinity }];
      const wanted = timeStepFor(max - min, count);
      const { before, at } = placesOf(wanted.unit === "minute" && !hasTime ? { unit: "day", size: 1 } : wanted);
      const found: ChartTick<ChartTime>[] = [];
      for (let n = before(min); found.length < 1000; n++) {
        const minute = at(n);
        if (minute > max) break;
        if (minute >= min) found.push({ value: timeAt(minute), position: place(minute), level: levelIn(wanted, n) });
      }
      return found;
    },
  };
};
