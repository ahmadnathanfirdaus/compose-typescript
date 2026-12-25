/** A time on the clock, without a day: "19:30". Later times are larger, so `a < b` works. */
export type LocalTime = `${number}:${number}`;

export interface TimeParts {
  /** 0 to 23 */
  hour: number;
  minute: number;
}

const DAY = 24 * 60;
const pad = (n: number) => String(n).padStart(2, "0");

const read = (text: string): TimeParts | null => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text);
  return match && { hour: Number(match[1]), minute: Number(match[2]) };
};

export const localTimeOrNull = (hour: number, minute: number): LocalTime | null => {
  const text = `${pad(hour)}:${pad(minute)}`;
  return read(text) ? (text as LocalTime) : null;
};
export const localTime = (hour: number, minute: number): LocalTime => {
  const time = localTimeOrNull(hour, minute);
  if (!time) throw new RangeError(`There is no time ${hour}:${minute}. Hours go from 0 to 23, and minutes from 0 to 59.`);
  return time;
};

/** Reads "19:30", and drops the seconds of "19:30:15". For what people type there is parseTime(). */
export const localTimeFromIso = (text: string): LocalTime | null => {
  const minutes = text.replace(/^(\d\d:\d\d):[0-5]\d(\.\d+)?$/, "$1");
  return read(minutes) ? (minutes as LocalTime) : null;
};
export const isLocalTime = (value: unknown): value is LocalTime => typeof value === "string" && read(value) !== null;

export const timePartsOf = (time: LocalTime): TimeParts => {
  const parts = read(time);
  if (!parts) throw new RangeError(`"${time}" is not a time. Times look like "19:30".`);
  return parts;
};

export const minuteOfDay = (time: LocalTime): number => {
  const { hour, minute } = timePartsOf(time);
  return hour * 60 + minute;
};
/** Goes on after midnight: 1500 is 01:00. */
export const timeOfMinute = (minutes: number): LocalTime => {
  const m = ((minutes % DAY) + DAY) % DAY;
  return localTime(Math.floor(m / 60), m % 60);
};
/** Past midnight it starts over. To move on to the next day, use plusMinutes() on a LocalDateTime. */
export const plusMinutesOfDay = (time: LocalTime, minutes: number): LocalTime => timeOfMinute(minuteOfDay(time) + minutes);

export const coerceTimeIn = (time: LocalTime, min?: LocalTime | null, max?: LocalTime | null): LocalTime =>
  min && time < min ? min : max && time > max ? max : time;

/** The nearest time that is a multiple of `step` minutes after midnight, within the same day. */
export const roundTime = (time: LocalTime, step: number): LocalTime => {
  const last = Math.floor((DAY - 1) / step) * step;
  return timeOfMinute(Math.min(last, Math.round(minuteOfDay(time) / step) * step));
};
