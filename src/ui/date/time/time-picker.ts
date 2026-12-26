import {
  rememberLocale, remember, rememberUpdatedState, mutableStateOf, Alignment, Arrangement, Modifier, onFocusChanged, Column, Row, Icon, type ModifierChain, type WithModifier,
} from "../../../framework.ts";
import { textCss, TextInput } from "../../../building-blocks/index.ts";
import { dayPeriodNames, usesHour12, toAsciiDigits, twoDigits, TimePickerState, type TimeLimits, type LocalTime } from "../../../date/index.ts";
import { lookFor, lookModifier, type Look } from "../../look/customize.ts";
import { fittingColors } from "../../table/fitting-colors.ts";
import { sunken } from "../../look/relief.ts";
import { readableOn } from "../../theme/color-from-accent.ts";
import { Colors, Typography } from "../../theme/theme.ts";
import { IconButton } from "../../button/button.ts";
import { SegmentedButton, SingleChoiceSegmentedButtonRow } from "../../button/segmented-button.ts";
import { Text } from "../../text/text.ts";
import { FormValue } from "../calendar/date-picker.ts";
import { rememberDateLabels, type DateLabels } from "../labels.ts";
import { TimeDial } from "./time-dial.ts";
import { TimeEntry } from "./time-entry.ts";
import { toHour12, type TimePart } from "./time-math.ts";

/**
 * `container` and `border` are for the hours and minutes, `selected` for the one that the clock shows, `track` for the clock, and
 * `handle` for its hand.
 */
export type TimePickerColors = "container" | "content" | "border" | "selected" | "selectedContent" | "track" | "handle";
/** `field` is the hours and the minutes, `dial` the clock, `handle` the round end of its hand, and `number` every number on it. */
export type TimePickerParts = "field" | "separator" | "dial" | "handle" | "number";
/** `shape`, `textStyle`, and `contentPadding` are for the hours and the minutes. */
export interface TimePickerLook extends Look<TimePickerColors, TimePickerParts> {}
declare module "../../look/customize.ts" {
  interface ComponentLooks { timePicker: TimePickerLook }
}

export interface TimeOptions extends TimeLimits {
  locale?: string;
  /** true for 7:30 PM, false for 19:30. The default is what the language uses. */
  hour12?: boolean;
  labels?: Partial<DateLabels>;
}
export interface TimePickerProps extends TimeOptions, WithModifier, TimePickerLook {
  /** What the time is for, e.g. "Starts at". */
  label: string;
  /** From rememberTimePickerState(). Or keep the time yourself, with `value` and `onValueChange`. */
  state?: TimePickerState;
  value?: LocalTime | null;
  /** Always a time that is allowed: one outside the limits becomes the nearest one. null while a part is missing. */
  onValueChange?: (time: LocalTime | null) => void;
  /** Adds a clock whose hand can be dragged, for touch. A button switches back to typing. */
  dial?: boolean;
  enabled?: boolean;
  /** Sends the time with a form, as "19:30". */
  name?: string;
}

const KEYBOARD = ["M3 6h18v12H3z", "M7 10h.01", "M11 10h.01", "M15 10h.01", "M8 14h8"];
export const CLOCK_ICON = ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18", "M12 7v5l3 2"];

const digits = { ...Typography.headline, fontWeight: 600 };
/** In em, so it grows with the digits. */
const fieldModifier = ({ colors: given, parts, ...look }: TimePickerLook, isActive: boolean): ModifierChain => {
  const colors = fittingColors(given);
  let m = sunken(colors.container).css(textCss({ style: digits })).width("2.6em").height("2em").padding(0).border(1, colors.border ?? Colors.controlOutline)
    .color(colors.content ?? Colors.onSurface).css({ "text-align": "center", "font-variant-numeric": "tabular-nums" }).overrideWith(lookModifier(look));
  const { selected } = colors;
  if (isActive) {
    m = m.background(selected ?? Colors.selected).color(colors.selectedContent ?? (selected ? readableOn(selected) : Colors.onSurface)).border(1, Colors.primaryText).css({ "border-width": "2px" });
  }
  return m.overrideWith(parts?.field);
};

/** Hours and minutes to type or to change with the arrow keys, with an optional dial. */
export const TimePicker = (props: TimePickerProps): void => {
  const look = lookFor("timePicker", props);
  const p: TimePickerProps = { ...props, ...look };
  const own = remember(() => new TimePickerState());
  const state = p.state ?? own;
  const locale = p.locale ?? rememberLocale();
  const { min, max, minuteStep = 1, enabled = true } = p;
  const isHour12 = p.hour12 ?? usesHour12(locale);
  const labels = rememberDateLabels("TimePicker", p.labels, ["hours", "minutes", ...(isHour12 ? ["dayPeriod" as const] : []), ...(p.dial ? ["useKeyboard" as const, "useDial" as const] : [])]);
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
  const { hour, minute, isPm } = entry.parts;
  const showDial = Boolean(p.dial) && !typing.value;
  const part = entry.part.value;
  const input = { entry, locale, enabled, showDial, look };

  Column({
    modifier: Modifier.attrs({ role: "group", "aria-label": p.label }).alpha(enabled ? 1 : 0.5)
      .then(onFocusChanged(({ hasFocus }) => { if (!hasFocus) entry.leave(); })).overrideWith(p.modifier),
    verticalArrangement: Arrangement.spacedBy(16), horizontalAlignment: Alignment.CenterHorizontally,
  }, () => {
    Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(12, Arrangement.Center), verticalAlignment: Alignment.CenterVertically }, () => {
      // Hours come first in every language, also in those written from right to left.
      Row({ modifier: Modifier.css({ direction: "ltr" }), horizontalArrangement: Arrangement.spacedBy(6), verticalAlignment: Alignment.CenterVertically }, () => {
        PartInput({ ...input, part: "hour", label: labels.hours, n: hour === null ? null : isHour12 ? toHour12(hour) : hour, max: isHour12 ? 12 : 23, min: isHour12 ? 1 : 0, active: showDial && part === "hour" });
        Text(":", { style: digits, color: p.colors?.content, modifier: Modifier.attr("aria-hidden", "true").overrideWith(p.parts?.separator) });
        PartInput({ ...input, part: "minute", label: labels.minutes, n: minute, max: 59, min: 0, active: showDial && part === "minute" });
      });
      if (isHour12) {
        const names = dayPeriodNames(locale);
        SingleChoiceSegmentedButtonRow({ label: labels.dayPeriod }, () => {
          SegmentedButton({ selected: !isPm, enabled, onClick: () => entry.setPm(false), icon: noIcon }, () => Text(names[0]));
          SegmentedButton({ selected: isPm, enabled, onClick: () => entry.setPm(true), icon: noIcon }, () => Text(names[1]));
        });
      }
      if (p.dial) {
        IconButton({ contentDescription: showDial ? labels.useKeyboard : labels.useDial, enabled, onClick: () => { typing.value = !typing.value; } }, () => {
          Icon(showDial ? KEYBOARD : CLOCK_ICON);
        });
      }
    });
    if (showDial) TimeDial({ entry, part, hour, minute, isPm, isHour12, minuteStep, locale, enabled, look, label: part === "hour" ? labels.hours : labels.minutes });
  });
  FormValue(p.name, value);
};
const noIcon = () => {};

interface PartInputProps {
  entry: TimeEntry;
  part: TimePart;
  label: string;
  n: number | null;
  min: number;
  max: number;
  locale: string;
  enabled: boolean;
  showDial: boolean;
  /** The dial shows this part. */
  active: boolean;
  look: TimePickerLook;
}
const PartInput = (p: PartInputProps): void => {
  const { entry, part, n, locale } = p;
  const shown = entry.typed(part) ?? (n === null ? "" : twoDigits(n, locale));
  TextInput({
    tag: "input", inputRef: entry.inputs[part], modifier: fieldModifier(p.look, p.active),
    value: shown, onValueChange: (text) => entry.type(part, toAsciiDigits(text, locale).replace(/\D/g, "")),
    onKeyEvent: (e) => entry.onKey(part, e),
    attrs: {
      type: "text", role: "spinbutton", placeholder: "--", autocomplete: "off", disabled: !p.enabled, "aria-label": p.label,
      // With the dial open there is no need for the keyboard of a phone, which would cover it.
      inputmode: p.showDial ? "none" : "numeric",
      "aria-valuemin": p.min, "aria-valuemax": p.max, "aria-valuenow": n,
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
