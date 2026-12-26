import { Alignment, Arrangement, Modifier, rememberLocale, Row, Icon, type ModifierChain, type WithModifier } from "../../../framework.ts";
import { textCss } from "../../../building-blocks/index.ts";
import { BasicTimeInput, BasicTimePicker, rememberDateLabels, usesHour12, type TimePickerBehavior } from "../../../date/index.ts";
import { lookFor, lookModifier, type Look } from "../../look/customize.ts";
import { fittingColors } from "../../table/fitting-colors.ts";
import { sunken } from "../../look/relief.ts";
import { readableOn } from "../../theme/color-from-accent.ts";
import { Colors, Typography } from "../../theme/theme.ts";
import { IconButton } from "../../button/button.ts";
import { SegmentedButton, SingleChoiceSegmentedButtonRow } from "../../button/segmented-button.ts";
import { Text } from "../../text/text.ts";
import { TimeDial } from "./time-dial.ts";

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

export interface TimePickerProps extends TimePickerBehavior, WithModifier, TimePickerLook {}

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
  const { enabled = true } = p;
  const locale = p.locale ?? rememberLocale();
  const labels = rememberDateLabels("TimePicker", p.labels, [
    "hours", "minutes", ...(p.hour12 ?? usesHour12(locale) ? ["dayPeriod" as const] : []), ...(p.dial ? ["useKeyboard" as const, "useDial" as const] : []),
  ]);
  BasicTimePicker({
    label: p.label, state: p.state, value: p.value, onValueChange: p.onValueChange, min: p.min, max: p.max, minuteStep: p.minuteStep, hour12: p.hour12, dial: p.dial, enabled, name: p.name, locale, labels,
    modifier: Modifier.alpha(enabled ? 1 : 0.5).overrideWith(p.modifier), verticalArrangement: Arrangement.spacedBy(16), horizontalAlignment: Alignment.CenterHorizontally,
  }, ({ isHour12, isPm, setPm, dayPeriods, showsDial, toggleDial, part }) => {
    const Digits = (of: "hour" | "minute") => BasicTimeInput({ part: of, modifier: fieldModifier(look, showsDial && part === of) });
    Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(12, Arrangement.Center), verticalAlignment: Alignment.CenterVertically }, () => {
      // Hours come first in every language, also in those written from right to left.
      Row({ modifier: Modifier.css({ direction: "ltr" }), horizontalArrangement: Arrangement.spacedBy(6), verticalAlignment: Alignment.CenterVertically }, () => {
        Digits("hour");
        Text(":", { style: digits, color: p.colors?.content, modifier: Modifier.attr("aria-hidden", "true").overrideWith(p.parts?.separator) });
        Digits("minute");
      });
      if (isHour12) {
        SingleChoiceSegmentedButtonRow({ label: labels.dayPeriod }, () => {
          SegmentedButton({ selected: !isPm, enabled, onClick: () => setPm(false), icon: noIcon }, () => Text(dayPeriods[0]));
          SegmentedButton({ selected: isPm, enabled, onClick: () => setPm(true), icon: noIcon }, () => Text(dayPeriods[1]));
        });
      }
      if (p.dial) IconButton({ contentDescription: showsDial ? labels.useKeyboard : labels.useDial, enabled, onClick: toggleDial }, () => Icon(showsDial ? KEYBOARD : CLOCK_ICON));
    });
    if (showsDial) TimeDial(look);
  });
};
const noIcon = () => {};
