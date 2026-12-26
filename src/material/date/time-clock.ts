import { BasicButton, Element, Modifier, Row, type ModifierChain, type WithModifier } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import { BasicTimeDial, BasicTimePicker, dialHandLine, type DialHand, type TimePickerBehavior, type TimePickerScope } from "../../date/index.ts";
import { IconButton } from "../button/icon-button.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { CHEVRON_LEFT, CHEVRON_RIGHT } from "../icon/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { ripple } from "../press/ripple.ts";
import { Colors, createTransition } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf, lightDark } from "../theme/tones.ts";
import { variantModifier } from "../typography/typography.ts";
import { dateWords } from "./date-words.ts";

/** `clock` is the face, and `selected` the hand and what it points at. */
export type TimeClockColors = "container" | "content" | "clock" | "selected" | "selectedContent";
export type TimeClockParts = "clock" | "pin" | "pointer" | "thumb" | "number" | "arrowSwitcher" | "ampmButton";
export interface TimeClockDefaults extends Look<TimeClockColors, TimeClockParts> {
  /** Without the arrows that go from the hours to the minutes and back. */
  hideViewSwitcher?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { timeClock: TimeClockDefaults }
}
/** What every clock of this design system is told. */
export interface TimeBasics extends Omit<TimePickerBehavior, "label" | "dial">, WithModifier {
  /** What the time is for, e.g. "Starts at", for screen readers. */
  contentDescription: string;
}
export interface TimeClockProps extends TimeBasics, TimeClockDefaults {}

const middle = Modifier.position("absolute").css({ translate: "-50% -50%", "pointer-events": "none" });
const Hand = (hand: DialHand, p: TimeClockDefaults): void => {
  const { colors = {}, parts = {} } = p;
  const color = colors.selected ?? Colors.primary;
  Element("span", { modifier: dialHandLine(hand, 2).css({ "background-color": color }).then(forcedShape("fill")).overrideWith(parts.pointer) });
  Element("span", { modifier: middle.size(6).css({ left: "50%", top: "50%", "border-radius": "50%", "background-color": color }).then(forcedShape("fill")).overrideWith(parts.pin) });
  const thumb = middle.size(36).css({ "border-radius": "50%", "background-color": color, display: "grid", "place-items": "center" }).then(forcedShape("fill")).style({ left: hand.left, top: hand.top });
  Element("span", { modifier: thumb.overrideWith(parts.thumb) }, () => {
    // Between two numbers there is nothing to read, so a dot shows the exact place.
    if (hand.isBetween) Element("span", { modifier: Modifier.size(4).css({ "border-radius": "50%", "background-color": onSelected(colors) }) });
  });
};
const onSelected = ({ selected, selectedContent }: NonNullable<TimeClockDefaults["colors"]>): string => selectedContent ?? (selected ? contrastTextOn(selected) : Colors.primaryContrastText);

/** Internal: AM or PM inside of the clock, at the bottom. */
const PeriodInClock = (time: TimePickerScope, isPm: boolean, { colors = {}, parts = {} }: TimeClockDefaults): void => {
  const isOn = time.isPm === isPm;
  const { selected } = colors;
  const [rest, over] = isOn ? [selected ?? Colors.primary, selected ? darkToneOf(selected) : Colors.primaryDark] : ["transparent", Colors.actionHover];
  const m = variantModifier("caption").position("absolute").size(36).css({
    bottom: "8px", [isPm ? "right" : "left"]: "-26px", display: "grid", "place-items": "center", "border-radius": "50%", padding: "0", cursor: "pointer", "background-color": rest,
  }).color(isOn ? onSelected(colors) : colors.content ?? Colors.textPrimary).transition(createTransition("background-color", { duration: "shortest" })).hover((at) => at.css({ "background-color": over })).then(ripple({ centered: true }));
  BasicButton({ enabled: time.enabled, onClick: () => time.setPm(isPm), modifier: m.attr("aria-pressed", String(isOn)).overrideWith(parts.ampmButton) }, () => Element("span", { text: time.dayPeriods[isPm ? 1 : 0] }));
};

interface ClockViewOptions extends TimeClockDefaults {
  /** AM and PM are somewhere else, such as above the clock. */
  hidesPeriod?: boolean;
}
/** Internal: the face with its hand, for inside of a BasicTimePicker. */
export const ClockView = (time: TimePickerScope, p: ClockViewOptions): void => {
  const { colors = {}, parts = {} } = p;
  const number = Modifier.size(36).css({ display: "flex", "align-items": "center", "justify-content": "center", "border-radius": "50%", "font-variant-numeric": "tabular-nums" });
  const numberLook = (isInner: boolean, isSelected: boolean): ModifierChain =>
    number.then(isInner ? variantModifier("body2") : variantModifier("body1")).color(!time.enabled ? Colors.textDisabled : isSelected ? onSelected(colors) : isInner ? Colors.textSecondary : colors.content ?? Colors.textPrimary).overrideWith(parts.number);
  Element("div", { modifier: Modifier.position("relative").size(220).css({ margin: "16px", "max-width": "100%", direction: "ltr" }) }, () => {
    BasicTimeDial({
      // The original has the first one in dark mode too, where nobody can see it.
      modifier: Modifier.size("100%").css({ "border-radius": "50%", "background-color": colors.clock ?? lightDark("rgb(0 0 0/.07)", "rgb(255 255 255/.08)") }).overrideWith(parts.clock),
      hand: (hand) => Hand(hand, p), numberModifier: ({ isInner, isSelected }) => numberLook(isInner, isSelected),
    });
    if (time.isHour12 && !p.hidesPeriod) {
      Element("div", { attrs: { role: "group", "aria-label": time.labels.dayPeriod } }, () => { PeriodInClock(time, false, p); PeriodInClock(time, true, p); });
    }
  });
  if (p.hideViewSwitcher) return;
  const { labels, part, showPart, enabled } = time;
  Row({ modifier: Modifier.position("absolute").css({ "inset-inline-end": "12px", top: "15px", gap: "24px" }).overrideWith(parts.arrowSwitcher) }, () => {
    const Arrow = (to: "hour" | "minute", icon: string) => IconButton({ contentDescription: to === "hour" ? labels.hours : labels.minutes, enabled, edge: to === "hour" ? "end" : "start", modifier: Modifier.attrs({ "aria-disabled": part === to ? "true" : undefined }), onClick: () => showPart(to) },
      () => SvgIcon(icon, { modifier: Modifier.attr("data-m-cal-arrow", "") }));
    Arrow("hour", CHEVRON_LEFT);
    Arrow("minute", CHEVRON_RIGHT);
  });
};

/** Internal: around the parts of a clock. */
export const clockBox = Modifier.css({ position: "relative", display: "flex", "flex-direction": "column", "align-items": "center", width: "320px", "max-width": "100%", "box-sizing": "border-box" });

/**
 * The face of a clock with a hand to drag, first for the hours and then for the minutes:
 *
 *   TimeClock({ contentDescription: "Starts at", value: time.value, onValueChange: (next) => { time.value = next; } });
 *
 * It is a slider for the keyboard and for screen readers. For a time to type, take a TimePicker.
 */
export const TimeClock = (props: TimeClockProps): void => {
  const p = { ...props, ...lookFor("timeClock", props) };
  const { contentDescription, shape, textStyle, contentPadding, colors, parts, modifier, hideViewSwitcher, labels, ...behavior } = p;
  const box = clockBox.then(variantModifier("body1")).css(colors?.container ? { "background-color": colors.container } : {});
  BasicTimePicker({
    ...behavior, enabled: isEnabledHere(p.enabled), label: contentDescription, labels: dateWords(labels), modifier: box.overrideWith(lookModifier({ shape, textStyle, contentPadding })).overrideWith(modifier),
  }, (time) => ClockView(time, { colors, parts, hideViewSwitcher }));
};
