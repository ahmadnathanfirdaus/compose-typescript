import { FormValue } from "../../basic/text/form-value.ts";
import { TextInput } from "../../basic/text/text-input.ts";
import type { WithModifier } from "../../foundation/element.ts";
import { Column, type ColumnProps } from "../../foundation/layout/flex.ts";
import { rememberLocale } from "../../i18n/locale.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier } from "../../style/modifier.ts";
import { onFocusChanged } from "../../style/modifier/focus.ts";
import { rememberDateLabels, type DateLabels } from "../date-labels.ts";
import type { TimeLimits } from "../date-limits.ts";
import { dayPeriodNames, usesHour12 } from "../date-names.ts";
import type { LocalTime } from "../local-time.ts";
import { toAsciiDigits, twoDigits } from "../native-digits.ts";
import { TimePickerState } from "../picker-state.ts";
import { TimeEntry } from "./time-entry.ts";
import { toHour12, type TimePart } from "./time-math.ts";

export interface TimeOptions extends TimeLimits {
  /** The default is the language of the page. */
  locale?: string;
  /** true for 7:30 PM, false for 19:30. The default is what the language uses. */
  hour12?: boolean;
  /** Words for this one alone. Those of the whole app come from `LocalDateLabels`. */
  labels?: Partial<DateLabels>;
}
/** What a time picker does, whatever it looks like. */
export interface TimePickerBehavior extends TimeOptions {
  /** What the time is for, e.g. "Starts at". */
  label: string;
  /** From rememberTimePickerState(). Or keep the time yourself, with `value` and `onValueChange`. */
  state?: TimePickerState;
  /** The chosen time, such as "19:30", or null for none. */
  value?: LocalTime | null;
  /** Always a time that is allowed: one outside the limits becomes the nearest one. null while a part is missing. */
  onValueChange?: (time: LocalTime | null) => void;
  /** Adds a clock whose hand can be dragged, for touch. A button switches back to typing. */
  dial?: boolean;
  /** false switches all of it off. */
  enabled?: boolean;
  /** Sends the time with a form, as "19:30". */
  name?: string;
}
export interface BasicTimePickerProps extends TimePickerBehavior, WithModifier, Pick<ColumnProps, "verticalArrangement" | "horizontalAlignment"> {}

/** What there is to draw in a BasicTimePicker. */
export interface TimePickerScope {
  labels: DateLabels;
  enabled: boolean;
  isHour12: boolean;
  /** For the choice between AM and PM. Only there when `isHour12`. */
  isPm: boolean;
  setPm: (isPm: boolean) => void;
  /** "AM" and "PM", or what the language has for them. */
  dayPeriods: readonly [string, string];
  /** Draw a BasicTimeDial. */
  showsDial: boolean;
  /** Switches between typing and the dial. */
  toggleDial: () => void;
  /** What the dial shows: the part that had the focus last. */
  part: TimePart;
  /** Shows the hours or the minutes on the dial, for buttons of your own. */
  showPart: (part: TimePart) => void;
}

/** What the inputs and the dial need from the picker around them. */
interface TimeContext extends Pick<TimeLimits, "min" | "max"> {
  entry: TimeEntry;
  scope: TimePickerScope;
  locale: string;
  minuteStep: number;
}
export const LocalTimePicker = compositionLocalOf<TimeContext>(() => {
  throw new Error("BasicTimeInput, BasicTimeDial, and BasicTimeList have to be inside a BasicTimePicker.");
});

/**
 * Hours and minutes to type or to change with the arrow keys, without a look. Digits go on to the minutes by themselves, "7" alone means
 * seven o'clock, and a time outside of the limits becomes the nearest one.
 *
 *   BasicTimePicker({ label: "Starts at", value: time.value, onValueChange: (next) => (time.value = next), labels }, ({ showsDial }) => {
 *     Row(() => { BasicTimeInput({ part: "hour" }); BasicText(":"); BasicTimeInput({ part: "minute" }); });
 *     if (showsDial) BasicTimeDial();
 *   });
 *
 * Hours come first in every language, also in those written from right to left, so give the row around them `direction: ltr`.
 */
export const BasicTimePicker = (p: BasicTimePickerProps, content: (time: TimePickerScope) => void): void => {
  const own = remember(() => new TimePickerState());
  const state = p.state ?? own;
  const locale = p.locale ?? rememberLocale();
  const { min, max, minuteStep = 1, enabled = true } = p;
  const isHour12 = p.hour12 ?? usesHour12(locale);
  const labels = rememberDateLabels("BasicTimePicker", p.labels, ["hours", "minutes", ...(isHour12 ? ["dayPeriod" as const] : []), ...(p.dial ? ["useKeyboard" as const, "useDial" as const] : [])]);
  const value = p.value === undefined ? state.selectedTime : p.value;
  if (import.meta.env.DEV && min && max && min > max) throw new Error(`TimePicker: min (${min}) is later than max (${max}). A span over midnight is not supported.`);

  const latest = rememberUpdatedState({
    value, min, max, minuteStep, isHour12,
    onValueChange: (time: LocalTime | null) => {
      if (p.value === undefined) state.selectedTime = time;
      p.onValueChange?.(time);
    },
  });
  const entry = remember(() => new TimeEntry(latest));
  const typing = remember(() => mutableStateOf(false));
  const scope: TimePickerScope = {
    labels, enabled, isHour12, isPm: entry.parts.isPm, setPm: (isPm) => entry.setPm(isPm), dayPeriods: dayPeriodNames(locale), part: entry.part.value, showPart: (part) => { entry.part.value = part; },
    showsDial: Boolean(p.dial) && !typing.value, toggleDial: () => { typing.value = !typing.value; },
  };

  Column({
    modifier: Modifier.attrs({ role: "group", "aria-label": p.label }).then(onFocusChanged(({ hasFocus }) => { if (!hasFocus) entry.leave(); })).overrideWith(p.modifier),
    verticalArrangement: p.verticalArrangement, horizontalAlignment: p.horizontalAlignment,
  }, () => CompositionLocalProvider([LocalTimePicker.provides({ entry, scope, locale, minuteStep, min, max })], () => content(scope)));
  FormValue(p.name, value);
};

export interface BasicTimeInputProps extends WithModifier {
  part: TimePart;
}
/** The hours or the minutes of a BasicTimePicker: an <input> with the arrow keys and the digits of the language. */
export const BasicTimeInput = ({ part, modifier = Modifier }: BasicTimeInputProps): void => {
  const { entry, scope, locale } = LocalTimePicker.current;
  const { labels, isHour12, enabled, showsDial } = scope;
  const { hour, minute } = entry.parts;
  const n = part === "minute" ? minute : hour !== null && isHour12 ? toHour12(hour) : hour;
  const [min, max] = part === "minute" ? [0, 59] : isHour12 ? [1, 12] : [0, 23];
  TextInput({
    tag: "input", inputRef: entry.inputs[part], modifier,
    value: entry.typed(part) ?? (n === null ? "" : twoDigits(n, locale)), onValueChange: (text) => entry.type(part, toAsciiDigits(text, locale).replace(/\D/g, "")),
    onKeyEvent: (e) => entry.onKey(part, e),
    attrs: {
      type: "text", role: "spinbutton", placeholder: "--", autocomplete: "off", disabled: !enabled, "aria-label": part === "hour" ? labels.hours : labels.minutes,
      // With the dial open there is no need for the keyboard of a phone, which would cover it.
      inputmode: showsDial ? "none" : "numeric",
      "aria-valuemin": min, "aria-valuemax": max, "aria-valuenow": n,
    },
    on: {
      focus: (e) => {
        entry.part.value = part;
        // Typing then replaces what is there.
        (e.currentTarget as HTMLInputElement).select();
      },
      // Letting go of the mouse takes the selection away again.
      click: (e) => { if (entry.typed(part) === null) (e.currentTarget as HTMLInputElement).select(); },
      blur: entry.finish,
    },
  });
};
