import { Modifier, Row, widgetCss, type ModifierChain } from "../../framework.ts";
import { useForcedColors } from "../../building-blocks/index.ts";
import { BasicTimeList, BasicTimePicker, type TimePickerScope } from "../../date/index.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf, tintOf } from "../theme/tones.ts";
import { variantModifier } from "../typography/typography.ts";
import { dateWords } from "./date-words.ts";
import type { TimeBasics } from "./time-clock.ts";

export interface MultiSectionDigitalClockDefaults extends Look<"container" | "content" | "border" | "selected" | "selectedContent", "section" | "item"> {
  /** Minutes between two of the choices. Default: 5, or `minuteStep` where there is one */
  timeStep?: number;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { multiSectionDigitalClock: MultiSectionDigitalClockDefaults }
}
export interface MultiSectionDigitalClockProps extends TimeBasics, MultiSectionDigitalClockDefaults {}

const useListCss = widgetCss("material-digital-clock", ["[data-m-time-list]>[data-k-choices]{scrollbar-width:thin;padding:3px 0;box-sizing:border-box}"]);

const itemLook = ({ colors = {}, parts = {}, shape }: MultiSectionDigitalClockDefaults): ModifierChain => {
  const { content = Colors.textPrimary, selected, selectedContent = selected ? contrastTextOn(selected) : Colors.primaryContrastText } = colors;
  const [area, over] = selected ? [selected, darkToneOf(selected)] : [Colors.primary, Colors.primaryDark];
  return variantModifier("body1").css({
    width: "48px", height: "40px", margin: "1px auto", padding: "8px", "box-sizing": "border-box", "text-align": "center", "font-variant-numeric": "tabular-nums", "outline-offset": "-2px", "background-color": "var(--m-item-rest,transparent)",
  }).color(content).hover((at) => at.css({ "background-color": `var(--m-item-over,${tintOf(selected ?? Colors.primaryText, "hover")})` })).focus((at) => at.css({ "background-color": `var(--m-item-over,${tintOf(selected ?? Colors.primaryText, "focus")})` }))
    // Below the pointer a chosen one gets darker, so its colors go in through variables.
    .selected((at) => at.css({ "--m-item-rest": area, "--m-item-over": over }).color(selectedContent)).disabled((at) => at.alpha(0.38).css({ cursor: "default" }))
    .overrideWith(lookModifier({ shape })).overrideWith(parts.item);
};
/** Internal: the lists next to each other, for inside of a BasicTimePicker. `height` is what they scroll in. */
export const DigitalView = (time: TimePickerScope, height: number, p: MultiSectionDigitalClockDefaults): void => {
  useListCss();
  // Contrast themes take the color of a chosen one away.
  useForcedColors();
  const item = itemLook(p);
  const list = (isFirst: boolean) => Modifier.css({ width: isFirst ? "56px" : "57px", height: `${height}px`, "flex-shrink": "0", "box-sizing": "border-box", ...(!isFirst && { "border-left": `1px solid ${p.colors?.border ?? Colors.divider}` }) })
    .attr("data-m-time-list", "").overrideWith(p.parts?.section);
  // Hours come first in every language, also in those written from right to left.
  Row({ modifier: Modifier.css({ direction: "ltr" }) }, () => {
    BasicTimeList({ part: "hour", modifier: list(true), choiceModifier: item });
    BasicTimeList({ part: "minute", minuteStep: p.timeStep, modifier: list(false), choiceModifier: item });
    if (time.isHour12) BasicTimeList({ part: "dayPeriod", modifier: list(false), choiceModifier: item });
  });
};

/**
 * Lists for the hours, for the minutes, and for AM or PM, next to each other. It is what a TimePicker opens on wide screens:
 *
 *   MultiSectionDigitalClock({ contentDescription: "Starts at", value: time.value, onValueChange: (next) => { time.value = next; } });
 */
export const MultiSectionDigitalClock = (props: MultiSectionDigitalClockProps): void => {
  const p = { ...props, ...lookFor("multiSectionDigitalClock", props) };
  const { contentDescription, shape, textStyle, contentPadding, colors, parts, modifier, timeStep, labels, ...behavior } = p;
  const box = Modifier.css({ width: "fit-content", ...(colors?.container && { "background-color": colors.container }) });
  BasicTimePicker({
    ...behavior, enabled: isEnabledHere(p.enabled), label: contentDescription, labels: dateWords(labels), modifier: box.overrideWith(lookModifier({ textStyle, contentPadding })).overrideWith(modifier),
  }, (time) => DigitalView(time, 232, { colors, parts, timeStep, shape }));
};
