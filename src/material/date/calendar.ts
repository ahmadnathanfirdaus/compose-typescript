import { BasicButton, Element, Modifier, Row, Alignment, type WithModifier } from "../../framework.ts";
import {
  BasicCalendar, rememberDateSelection, type CalendarButton, type CalendarHeader, type CalendarOptions, type CalendarSelection, type DatePickerState, type DateSelectionOptions, type LocalDate, type NameStyle,
} from "../../date/index.ts";
import { IconButton } from "../button/icon-button.ts";
import { DROP_DOWN } from "../form/glyphs.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { CHEVRON_LEFT, CHEVRON_RIGHT } from "../icon/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, createTransition, FontWeights } from "../theme/theme.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { Typography, variantModifier } from "../typography/typography.ts";
import { calendarColors, useCalendarCss } from "./calendar-css.ts";
import { dateWords } from "./date-words.ts";

/** `selected` is the circle of a chosen day, and what is below the days of a range follows from it. `weekDay` is for the letters above the days, and `today` for the line around that day. */
export type DateCalendarColors = "container" | "content" | "weekDay" | "selected" | "selectedContent" | "today";
/** `day` is the circle around a number, and `choice` a year or a month in the lists. */
export type DateCalendarParts = "calendarHeader" | "switchViewButton" | "previousIconButton" | "nextIconButton" | "weekDayLabel" | "day" | "choice";
export interface DateCalendarDefaults extends Look<DateCalendarColors, DateCalendarParts> {
  /** How the days of the week are written above the days: "S", "Sun", or "Sunday". Default: "narrow" */
  weekdayStyle?: NameStyle;
  /** Default: 3 */
  yearsPerRow?: 3 | 4;
  /** Default: 3 */
  monthsPerRow?: 3 | 4;
  /** Another month is just there, without coming in from the side. */
  reduceAnimations?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { dateCalendar: DateCalendarDefaults }
}

/** What every calendar of this design system is told. */
export interface CalendarBasics extends CalendarOptions, WithModifier, DateCalendarDefaults {
  /** What the date is for, e.g. "Birthday". Names the calendar for screen readers. */
  contentDescription: string;
  /** false switches all of it off. */
  enabled?: boolean;
  /** The day that is marked as today, for apps with a clock of their own. */
  today?: LocalDate | null;
  /** Takes the focus when the dialog around it opens. */
  autofocus?: boolean;
}

const Arrow = (button: CalendarButton, side: "start" | "end", p: DateCalendarDefaults): void => {
  const isPrevious = side === "start";
  IconButton({ ...button, edge: isPrevious ? "end" : "start", modifier: button.modifier.then(isPrevious ? p.parts?.previousIconButton : p.parts?.nextIconButton) }, () => {
    SvgIcon(isPrevious ? CHEVRON_LEFT : CHEVRON_RIGHT, { modifier: Modifier.attr("data-m-cal-arrow", "") });
  });
};
const Header = ({ title, isChoosing, titleButton, previous, next }: CalendarHeader, p: DateCalendarDefaults): void => {
  const { parts = {} } = p;
  const row = Modifier.css({ "min-height": "40px", "box-sizing": "border-box", width: "100%" }).padding({ left: 24, right: 12 }).margin({ top: 12, bottom: 4 });
  Row({ modifier: row.overrideWith(parts.calendarHeader), verticalAlignment: Alignment.CenterVertically }, () => {
    const look = variantModifier("body1").css({ display: "inline-flex", "align-items": "center", gap: "6px", "font-weight": FontWeights.medium, cursor: "pointer", "border-radius": "17px", "margin-inline-end": "auto", "text-align": "start" })
      .color("inherit").disabled((at) => at.css({ cursor: "default" }));
    BasicButton({ ...titleButton, modifier: look.then(titleButton.modifier).overrideWith(parts.switchViewButton) }, () => InheritText(() => {
      // A space without a width keeps the line while there is no title yet.
      Element("span", { text: title || "\u200b" });
      const circle = Modifier.css({ display: "inline-flex", padding: "5px", "border-radius": "50%" }).color(Colors.actionActive).transition(createTransition("background-color", { duration: "shortest" })).attr("data-m-cal-switch", "");
      Element("span", { modifier: circle }, () => SvgIcon(DROP_DOWN, { modifier: Modifier.css({ rotate: isChoosing ? "180deg" : "0deg" }).transition(createTransition("rotate")) }));
    }));
    if (previous) Arrow(previous, "start", p);
    Element("span", { modifier: Modifier.css({ width: "24px", "flex-shrink": "0" }) });
    if (next) Arrow(next, "end", p);
  });
};

/** Internal: the calendar for one date, several, or a range. */
export const Calendar = (props: CalendarBasics & { selection: CalendarSelection; months?: 1 | 2; name?: string }): void => {
  const p = { ...props, ...lookFor("dateCalendar", props) };
  const { contentDescription, shape, textStyle, contentPadding, colors, parts = {}, modifier, months = 1, weekdayStyle = "narrow", yearsPerRow = 3, dayModifier, reduceAnimations, labels, ...rest } = p;
  const base = variantModifier("body1").css({ width: months > 1 ? "640px" : "320px", "max-width": "100%", "box-sizing": "border-box", "padding-bottom": "11px", ...calendarColors(colors) });
  useCalendarCss();
  BasicCalendar({
    ...rest, label: contentDescription, labels: dateWords(labels), months, weekdayStyle, yearsPerRow, enabled: isEnabledHere(p.enabled),
    modifier: base.attr("data-m-cal", reduceAnimations ? "" : "moves").overrideWith(lookModifier({ shape, textStyle, contentPadding })).overrideWith(modifier),
    header: (header) => Header(header, p),
    monthTitle: (title) => Typography(title, { variant: "subtitle2", as: "div", align: "center", modifier: Modifier.attr("aria-hidden", "true") }),
    // What comes in from the side is cut off at the edge.
    monthsModifier: Modifier.css({ "overflow-x": "clip" }), weekdayModifier: parts.weekDayLabel, choicesModifier: Modifier.height("269px"), choiceModifier: parts.choice,
    dayModifier: dayModifier ? (date, state) => (parts.day ?? Modifier).overrideWith(dayModifier(date, state)) : () => parts.day,
  });
};

export interface DateCalendarProps extends CalendarBasics, Pick<DateSelectionOptions, "value" | "onValueChange"> {
  /** From rememberDatePickerState(), or keep the date yourself, with `value` and `onValueChange`. */
  state?: DatePickerState;
  /** Something else than one date, in the place of `value`, e.g. from rememberMultipleDateSelection(). For a range there is a DateRangeCalendar. */
  selection?: CalendarSelection;
  /** Sends the date with a form, as "2026-12-26". */
  name?: string;
}
/**
 * A calendar on the page, to choose a date from:
 *
 *   DateCalendar({ contentDescription: "Delivery", value: day.value, onValueChange: (date) => { day.value = date; } });
 *
 * The arrow keys go through days and weeks, Page Up and Page Down through months, and with Shift through years. The name of the month opens
 * a list of years.
 */
export const DateCalendar = (p: DateCalendarProps): void => {
  const { state, value, onValueChange, selection, ...rest } = p;
  const one = rememberDateSelection({ state, value, onValueChange });
  Calendar({ ...rest, selection: selection ?? one });
};
