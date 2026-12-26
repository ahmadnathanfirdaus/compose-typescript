import { Element, type WithModifier } from "../../foundation/element.ts";
import type { ModifierChain } from "../../style/modifier.ts";
import { useCalendarCss } from "../calendar/calendar-css.ts";
import { ChoiceList, type Choice } from "../calendar/choice-list.ts";
import { localTime } from "../local-time.ts";
import { twoDigits } from "../native-digits.ts";
import { LocalTimePicker } from "./basic-time-picker.ts";
import { toHour12 } from "./time-math.ts";

export interface BasicTimeListProps extends WithModifier {
  /** "dayPeriod" is the choice between AM and PM, which is only needed when `isHour12`. */
  part: "hour" | "minute" | "dayPeriod";
  /** Minutes between two choices. That of the picker by default, or 5 where it allows every minute. */
  minuteStep?: number;
  /** For every choice. */
  choiceModifier?: ModifierChain;
}

/**
 * The hours or the minutes of a BasicTimePicker as a list that scrolls, which begins at what is chosen. One Tab stop, with the arrow keys
 * in it. Put two or three of them next to each other, with `direction: ltr`, because hours come first in every language.
 */
export const BasicTimeList = (p: BasicTimeListProps): void => {
  useCalendarCss();
  const { entry, scope, locale, minuteStep, min, max } = LocalTimePicker.current;
  const { labels, isHour12, isPm, enabled, dayPeriods, setPm } = scope;
  const { hour, minute } = entry.parts;
  const isPossible = (from: string, to: string) => enabled && (!min || to >= min) && (!max || from <= max);
  const inHour = (value: number) => isPossible(localTime(value, 0), localTime(value, 59));
  const step = p.minuteStep ?? (minuteStep > 1 ? minuteStep : 5);

  const lists: Record<BasicTimeListProps["part"], () => { label: string; selected: number | null; choices: Choice[] }> = {
    hour: () => ({
      label: labels.hours, selected: hour,
      choices: Array.from({ length: isHour12 ? 12 : 24 }, (_, i) => {
        const value = isHour12 && isPm ? i + 12 : i;
        return { value, text: twoDigits(isHour12 ? toHour12(value) : value, locale), enabled: inHour(value) };
      }),
    }),
    minute: () => ({
      label: labels.minutes, selected: minute,
      choices: Array.from({ length: Math.ceil(60 / step) }, (_, i) => {
        const value = i * step;
        return { value, text: twoDigits(value, locale), enabled: hour === null ? enabled : isPossible(localTime(hour, value), localTime(hour, value)) };
      }),
    }),
    dayPeriod: () => ({
      label: labels.dayPeriod, selected: isPm ? 1 : 0,
      choices: dayPeriods.map((text, i) => ({ value: i, text, enabled: isPossible(localTime(12 * i, 0), localTime(12 * i + 11, 59)) })),
    }),
  };
  const { part } = p;
  // As high as what is around it, or as it is told. The choices scroll in it.
  Element("div", { modifier: p.modifier }, () => {
    ChoiceList({
      ...lists[part](), current: null, columns: 1, modifier: p.choiceModifier,
      onPick: (value) => {
        if (part === "dayPeriod") return setPm(value === 1);
        entry.part.value = part;
        entry.set(part, value);
      },
    });
  });
};
