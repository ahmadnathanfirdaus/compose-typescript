import { dayPeriodNames, usesHour12 } from "./date-names.ts";
import { plainFormat } from "./intl-formats.ts";
import { localTimeOrNull, type LocalTime } from "./local-time.ts";
import { toAsciiDigits } from "./native-digits.ts";

export interface TypedTime {
  time: LocalTime;
  /** false while more typing could still change it: "7:30" can become 7:30 PM. */
  isComplete: boolean;
}

const clean = (text: string, locale: string) => text.toLocaleLowerCase(locale).replace(/[\s.\u00a0\u202f\u200e\u200f\u061c]/g, "");
/** 0 for the hours before noon, 1 for those after it. English ones always work, because phones and clocks show them too. */
const periodOf = (word: string, locale: string): 0 | 1 | null => {
  for (const names of [dayPeriodNames(locale), dayPeriodNames("en"), ["a", "p"]]) {
    const at = names.findIndex((name) => clean(name, locale) === word);
    if (at >= 0) return at as 0 | 1;
  }
  return null;
};

/** Words that only say "hour", such as "h" in French. */
const isHourMark = (word: string, locale: string): boolean =>
  word === "h" || [undefined, true].some((hour12) => plainFormat(locale, { hour: "numeric", minute: "2-digit", hour12 }).formatToParts(0)
    .some((p) => p.type === "literal" && clean(p.value, locale) === word));

export const readTypedTime = (text: string, locale: string): TypedTime | null => {
  const rest = toAsciiDigits(text, locale);
  // The letter between hours and minutes, as in 19h30, is not a part of the day.
  const match = /^(\D*?)(\d{1,4})(?:\s*(?:[:.,٫\s]|h|h\s)\s*(\d{2}))?(?::\d{2})?(\D*)$/iu.exec(rest.trim());
  if (!match) return null;
  const [, before, first, second, after] = match;
  const words = `${before} ${after}`.split(/\s+/).map((word) => clean(word, locale)).filter((word) => word && !isHourMark(word, locale));
  const period = words.length ? periodOf(words.join(""), locale) : null;
  if (words.length && period === null) return null;
  if (second !== undefined && first.length > 2) return null;
  // "730" and "1930"
  const [hours, minutes] = second !== undefined || first.length <= 2 ? [first, second ?? "0"] : [first.slice(0, -2), first.slice(-2)];
  let hour = Number(hours);
  if (period !== null) {
    if (hour > 12) return null;
    hour = (hour % 12) + period * 12;
  }
  const time = localTimeOrNull(hour, Number(minutes));
  return time && { time, isComplete: second !== undefined && (period !== null || hour > 12 || (!usesHour12(locale) && hours.length === 2)) };
};

/** Reads "19:30", "19.30", "7:30 pm", "7pm", "1930", and "19h30". Without a part of the day the hours go up to 23. */
export const parseTime = (text: string, locale: string): LocalTime | null => readTypedTime(text, locale)?.time ?? null;
