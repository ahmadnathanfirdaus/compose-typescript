import type { TimeLimits } from "../date-limits.ts";
import { coerceTimeIn, localTime, type LocalTime } from "../local-time.ts";

export type TimePart = "hour" | "minute";

/** 0 and 12 are both written as 12. */
export const toHour12 = (hour: number): number => hour % 12 || 12;
export const fromHour12 = (hour: number, isPm: boolean): number => (hour % 12) + (isPm ? 12 : 0);

const wrap = (n: number, size: number) => ((n % size) + size) % size;
/** The nearest minute that is allowed, within the same hour. */
export const roundMinute = (minute: number, step: number): number => Math.min(Math.floor(59 / step) * step, Math.round(minute / step) * step);
/** The next or previous minute that is a multiple of the step: from 7 with steps of 15 to 15, or to 0. */
export const stepMinute = (minute: number, direction: number, step: number): number => {
  const at = minute / step;
  const next = direction > 0 ? Math.floor(at) + direction : Math.ceil(at) + direction;
  return wrap(next, Math.ceil(60 / step)) * step;
};
export const stepHour = (hour: number, direction: number): number => wrap(hour + direction, 24);

export const fitTime = (hour: number, minute: number, { min, max, minuteStep = 1 }: TimeLimits): LocalTime =>
  coerceTimeIn(localTime(hour, roundMinute(minute, minuteStep)), min, max);

export interface TypedPart {
  text: string;
  /** The number, once no other digit can follow. */
  done: number | null;
}
/** Digits of an hour or a minute as they come in: "1" can still become 12, while "7" is done. */
export const typePart = (digits: string, part: TimePart, isHour12: boolean): TypedPart => {
  const [min, max] = part === "minute" ? [0, 59] : isHour12 ? [1, 12] : [0, 23];
  // A third digit begins a new number.
  let text = digits.length > 2 ? digits.slice(2, 4) : digits;
  // "2" and then "9" is not an hour, so the 9 starts again.
  if (text.length === 2 && (Number(text) > max || Number(text) < min)) text = text.slice(1);
  const n = Number(text);
  const isDone = text !== "" && n >= min && (text.length === 2 || n * 10 > max);
  return { text, done: isDone ? n : null };
};

/** Places on the dial, as a part of its width. Hours after noon are on the inner ring of a dial with 24 hours. */
export const OUTER = 0.4;
export const INNER = 0.26;

export interface DialOptions {
  part: TimePart;
  isHour12: boolean;
  isPm: boolean;
  minuteStep: number;
}
export const dialAngle = (value: number, part: TimePart): number => (part === "hour" ? (value % 12) * 30 : value * 6);
export const dialRadius = (value: number, { part, isHour12 }: Pick<DialOptions, "part" | "isHour12">): number =>
  part === "hour" && !isHour12 && value >= 12 ? INNER : OUTER;
/** From the top left corner, in percent, rounded so that every computer writes the same. */
export const dialPlace = (angle: number, radius: number): { left: string; top: string } => {
  const radians = (angle * Math.PI) / 180;
  const percent = (n: number) => `${Number((50 + n * radius * 100).toFixed(2))}%`;
  return { left: percent(Math.sin(radians)), top: percent(-Math.cos(radians)) };
};
/** What is under a finger. x and y go from -0.5 to 0.5 with the middle of the dial at 0. */
export const dialValueAt = (x: number, y: number, { part, isHour12, isPm, minuteStep }: DialOptions): number => {
  const angle = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
  if (part === "minute") return (Math.round(angle / 6 / minuteStep) * minuteStep) % 60;
  const hour = Math.round(angle / 30) % 12;
  if (isHour12) return fromHour12(hour, isPm);
  return Math.hypot(x, y) < (OUTER + INNER) / 2 ? hour + 12 : hour;
};
