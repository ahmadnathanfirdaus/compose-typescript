import { BasicButton, Alignment, Modifier, Element, Row, Icon, type WithModifier } from "../../../framework.ts";
import { BasicCalendar, rememberDateLabels, type CalendarButton, type CalendarHeader, type CalendarOptions, type CalendarSelection, type LocalDate } from "../../../date/index.ts";
import { lookFor, lookModifier, type Look } from "../../look/customize.ts";
import { quiet } from "../../look/relief.ts";
import { fittingColors } from "../../table/fitting-colors.ts";
import { edgeOf, readableOn } from "../../theme/color-from-accent.ts";
import { Shapes, Sizes, Typography } from "../../theme/theme.ts";
import { IconButton } from "../../button/button.ts";
import { Text } from "../../text/text.ts";
import { calendarColors, useCalendarCss } from "./calendar-css.ts";

/** `selected`, `selectedContent`, and `edge` are for chosen days, `range` for the days between two of them, `label` for the names of the weekdays. */
export type CalendarColors = "container" | "content" | "label" | "selected" | "selectedContent" | "edge" | "range";
/** `title` is the button with the month, `arrow` those next to it, `day` the box around a number, and `choice` a year or a month in the lists. */
export type CalendarParts = "title" | "arrow" | "weekday" | "day" | "choice";
export interface CalendarLook extends Look<CalendarColors, CalendarParts> {}
declare module "../../look/customize.ts" {
  interface ComponentLooks { calendar: CalendarLook }
}

export interface CalendarProps extends CalendarOptions, WithModifier, CalendarLook {
  component: string;
  label: string;
  selection: CalendarSelection;
  months?: 1 | 2;
  enabled?: boolean;
  /** Known already, so the calendar is complete the first time it is drawn. */
  today?: LocalDate | null;
  /** Takes the focus when the dialog or popup around it opens. */
  autofocus?: boolean;
  name?: string;
  /** Something around it is the plate already, such as a dialog. */
  isBare?: boolean;
}

const titleButton = Modifier.css({ display: "inline-flex", "align-items": "center", gap: "4px", "text-align": "start" })
  .heightIn({ min: Sizes.row }).padding({ horizontal: 12, vertical: 4 }).borderRadius(Shapes.small).then(quiet());
/** Another color for what is chosen brings the text and the side that fit. */
const colorsOf = ({ selected, ...rest }: NonNullable<CalendarLook["colors"]> = {}) =>
  calendarColors({ ...(selected && { selected, selectedContent: readableOn(selected), edge: edgeOf(selected) }), ...rest });

export const Calendar = (props: CalendarProps): void => {
  const p: CalendarProps = { ...props, ...lookFor("calendar", props) };
  const { component, enabled = true, months = 1, isBare = false, shape, contentPadding, textStyle, colors, parts = {}, modifier, dayModifier, ...rest } = p;
  const labels = rememberDateLabels(component, p.labels, ["previousMonth", "nextMonth", "chooseMonth", "year", "month", ...(p.showWeekNumbers ? ["week" as const] : [])]);
  BasicCalendar({
    ...rest, labels, enabled, months,
    modifier: Modifier.alpha(enabled ? 1 : 0.5).css({ ...colorsOf(fittingColors(colors)), ...(months > 1 && { "--k-cal-months": "2" }) }).attr("data-k-cal", isBare ? "" : "plate")
      .overrideWith(lookModifier({ textStyle, ...(!isBare && { shape, contentPadding }) })).overrideWith(modifier),
    header: (header) => Header(header, parts),
    monthTitle: (title) => Text(title, { as: "div", style: Typography.label, textAlign: "center", modifier: Modifier.heightIn({ min: 28 }).attrs({ "aria-hidden": "true" }) }),
    monthsModifier: Modifier.css({ gap: "24px" }), weekdayModifier: parts.weekday,
    // The same room as the weeks.
    choicesModifier: Modifier.height("calc(36px + 6 * var(--k-cal-day))"), choiceModifier: parts.choice,
    dayModifier: dayModifier ? (date, state) => (parts.day ?? Modifier).overrideWith(dayModifier(date, state)) : () => parts.day,
  });
  // After those of the calendar itself, so they win where both say something.
  useCalendarCss();
};

const Header = ({ title, isChoosing, titleButton: button, previous, next }: CalendarHeader, parts: NonNullable<CalendarLook["parts"]>): void => {
  Row({ modifier: Modifier.fillMaxWidth().heightIn({ min: Sizes.control }), verticalAlignment: Alignment.CenterVertically }, () => {
    BasicButton({ ...button, modifier: titleButton.then(button.modifier).overrideWith(parts.title) }, () => {
      // A space without a width keeps the line while there is no title yet.
      Text(title || "\u200b", { style: Typography.titleSmall });
      Icon("M7 10l5 5 5-5", { size: 20, modifier: Modifier.rotate(isChoosing ? 180 : 0) });
    });
    Element("span", { modifier: Modifier.weight() });
    if (previous) Arrow(previous, "M15 6l-6 6 6 6", parts);
    if (next) Arrow(next, "M9 6l6 6-6 6", parts);
  });
};

const Arrow = (button: CalendarButton, path: string, parts: NonNullable<CalendarLook["parts"]>): void => {
  IconButton({ ...button, modifier: button.modifier.then(parts.arrow) }, () => Icon(path, { modifier: Modifier.attr("data-k-cal-arrow", "") }));
};
