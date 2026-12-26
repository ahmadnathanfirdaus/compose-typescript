import {
  BasicButton, rememberLocale, key, remember, rememberUpdatedState, Alignment, Modifier, Element, Column, Row, Announcement, Icon, type ModifierChain, type WithModifier,
} from "../../../framework.ts";
import {
  dateProblem, monthNames, formatDate, formatDateRange, coerceDateIn, datePartsOf, endOfMonth, localDate, plusMonths, startOfMonth,
  plainNumber, rememberToday, firstDayOfWeek, type DateLimits, type LocalDate, type Weekday, type DisplayedMonth,
} from "../../../date/index.ts";
import { lookFor, lookModifier, type Look } from "../../look/customize.ts";
import { quiet } from "../../look/relief.ts";
import { fittingColors } from "../../table/fitting-colors.ts";
import { edgeOf, readableOn } from "../../theme/color-from-accent.ts";
import { Shapes, Sizes, Typography } from "../../theme/theme.ts";
import { IconButton } from "../../button/button.ts";
import { Text } from "../../text/text.ts";
import { rememberDateLabels, type DateLabels } from "../labels.ts";
import { calendarColors, useCalendarCss } from "./calendar-css.ts";
import { CalendarController, type CalendarSnapshot } from "./calendar-controller.ts";
import { yearsFrom, type CalendarMarks } from "./calendar-math.ts";
import { ChoiceList } from "./choice-list.ts";
import { MonthTable, type CalendarDayState } from "./month-table.ts";

/** `selected`, `selectedContent`, and `edge` are for chosen days, `range` for the days between two of them, `label` for the names of the weekdays. */
export type CalendarColors = "container" | "content" | "label" | "selected" | "selectedContent" | "edge" | "range";
/** `title` is the button with the month, `arrow` those next to it, `day` the box around a number, and `choice` a year or a month in the lists. */
export type CalendarParts = "title" | "arrow" | "weekday" | "day" | "choice";
export interface CalendarLook extends Look<CalendarColors, CalendarParts> {}
declare module "../../look/customize.ts" {
  interface ComponentLooks { calendar: CalendarLook }
}

/** What every calendar can do, whether one date, several, or a range is chosen in it. */
export interface CalendarOptions extends DateLimits {
  /** The default is the language of the page. */
  locale?: string;
  /** The default is what is usual where the language is spoken: 1 is Monday, 7 is Sunday. */
  firstDay?: Weekday;
  /** Numbers of the weeks as in ISO 8601, in a column of their own. */
  showWeekNumbers?: boolean;
  /** Also shows the last days of the month before and the first ones of the next, which can be chosen too. */
  showOutsideDates?: boolean;
  /** Decides which day is marked as today. The default is the time zone of the device. */
  timeZone?: string;
  /** For something small below the number, such as a dot. It takes the color of the text, and screen readers skip it. */
  dayContent?: (date: LocalDate) => void;
  /** What dayContent says, in words: "2 events". Read after the date. */
  dayDescription?: (date: LocalDate) => string | undefined;
  /** For one day, e.g. a color for a holiday. To change all of them, use `parts`. */
  dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined;
  /** Height of a day in px, at least 44. More makes room for dayContent. */
  dayHeight?: number;
  /** "years" begins with the list of years, which is the quickest way to a birthday. */
  initialView?: "days" | "years";
  labels?: Partial<DateLabels>;
}

export interface CalendarProps extends CalendarOptions, WithModifier, CalendarLook {
  component: string;
  label: string;
  display: DisplayedMonth;
  marks: CalendarMarks;
  onPick: (date: LocalDate) => void;
  monthCount?: 1 | 2;
  isMultiple?: boolean;
  enabled?: boolean;
  /** Known already, so the calendar is complete the first time it is drawn. */
  today?: LocalDate | null;
  /** Takes the focus when the dialog or popup around it opens. */
  autofocus?: boolean;
  /** Something around it is the plate already, such as a dialog. */
  isBare?: boolean;
}

/** The years to choose from when the app sets no limits. */
const EARLIEST: LocalDate = "1900-01-01";
const LATEST: LocalDate = "2100-12-31";

const titleButton = Modifier.css({ display: "inline-flex", "align-items": "center", gap: "4px", "text-align": "start" })
  .heightIn({ min: Sizes.row }).padding({ horizontal: 12, vertical: 4 }).borderRadius(Shapes.small).then(quiet());
/** Another color for what is chosen brings the text and the side that fit. */
const colorsOf = ({ selected, ...rest }: NonNullable<CalendarLook["colors"]> = {}) =>
  calendarColors({ ...(selected && { selected, selectedContent: readableOn(selected), edge: edgeOf(selected) }), ...rest });
const secondMonth = Modifier.css({ display: "none" }).md((m) => m.css({ display: "block" }));

export const Calendar = (props: CalendarProps): void => {
  const look = lookFor("calendar", props);
  const p: CalendarProps = { ...props, ...look };
  useCalendarCss();
  const { marks, display, min = EARLIEST, max = LATEST, monthCount = 1, enabled = true, isSelectable } = p;
  const locale = p.locale ?? rememberLocale();
  const firstDay = p.firstDay ?? firstDayOfWeek(locale);
  const labels = rememberDateLabels(p.component, p.labels, ["previousMonth", "nextMonth", "chooseMonth", "year", "month", ...(p.showWeekNumbers ? ["week" as const] : [])]);
  const today = p.today === undefined ? rememberToday(p.timeZone).value : p.today;

  const shown = display.displayedMonth ?? marks.selected[0] ?? today;
  const month = shown && startOfMonth(coerceDateIn(shown, startOfMonth(min), max));
  const titleOf = (first: LocalDate) => (monthCount === 1 ? monthTitle(first, locale)
    : formatDateRange({ start: first, end: plusMonths(first, 1) }, locale, { month: "long", year: "numeric" }));

  const latest = rememberUpdatedState<CalendarSnapshot>({ display, month, monthCount, min, max, firstDay, enabled, onPick: p.onPick, titleOf });
  const controller = remember(() => {
    const created = new CalendarController(latest);
    if (p.initialView) created.view.value = p.initialView;
    return created;
  });
  const view = controller.view.value;

  const canPick = (date: LocalDate) => enabled && dateProblem(date, { min: p.min, max: p.max, isSelectable }) === null;
  const describe = (date: LocalDate) => {
    const { start, end } = marks.range ?? {};
    const words = [date === start && labels.rangeStart, date === end && labels.rangeEnd, p.dayDescription?.(date)].filter(Boolean);
    return words.length ? words.join(", ") : undefined;
  };

  Column({
    modifier: Modifier.fillMaxWidth().alpha(enabled ? 1 : 0.5).css({ ...colorsOf(fittingColors(p.colors)), ...(monthCount > 1 && { "--k-cal-months": "2" }) })
      .then(p.dayHeight ? Modifier.style({ "--k-cal-day": `${p.dayHeight}px` }).attr("data-k-cal-tall", "") : undefined)
      .attrs({ role: "group", "aria-label": p.label, "data-k-cal": p.isBare ? "" : "plate" }).ref(controller.root)
      .overrideWith(lookModifier({ textStyle: p.textStyle, ...(!p.isBare && { shape: p.shape, contentPadding: p.contentPadding }) })).overrideWith(p.modifier),
  }, () => {
    Header({ controller, title: month ? titleOf(month) : "", month, monthCount, min, max, enabled, labels, parts: p.parts });
    if (view !== "days") {
      YearsAndMonths({ controller, month, today, min, max, locale, labels, autofocus: p.autofocus, choice: p.parts?.choice });
    } else {
      Row({ modifier: Modifier.fillMaxWidth().css({ gap: "24px" }) }, () => {
        for (let i = 0; i < monthCount; i++) {
          const own = month && plusMonths(month, i);
          key(i, () => Element("div", { modifier: (i ? secondMonth : Modifier).css({ flex: "1 1 0", "min-width": "0" }) }, () => {
            const title = own ? monthTitle(own, locale) : "";
            if (monthCount > 1) {
              Text(title, { as: "div", style: Typography.label, textAlign: "center", modifier: Modifier.heightIn({ min: 28 }).attrs({ "aria-hidden": "true" }) });
            }
            MonthTable({
              controller, month: own, title, locale, firstDay, today, marks, canPick, describe,
              weekLabel: p.showWeekNumbers ? labels.week : undefined, showOutsideDates: p.showOutsideDates && monthCount === 1,
              isMultiple: p.isMultiple, autofocus: p.autofocus && i === 0, dayContent: p.dayContent, dayModifier: p.dayModifier, parts: p.parts,
            });
          }));
        }
      });
    }
    Announcement(controller.announcement.value);
  });
};

const monthTitle = (month: LocalDate, locale: string) => formatDate(month, locale, { month: "long", year: "numeric" });

interface HeaderProps {
  controller: CalendarController;
  title: string;
  month: LocalDate | null;
  monthCount: number;
  min: LocalDate;
  max: LocalDate;
  enabled: boolean;
  labels: DateLabels;
  parts: CalendarLook["parts"];
}
const Header = ({ controller, title, month, monthCount, min, max, enabled, labels, parts = {} }: HeaderProps): void => {
  const view = controller.view.value;
  Row({ modifier: Modifier.fillMaxWidth().heightIn({ min: Sizes.control }), verticalAlignment: Alignment.CenterVertically }, () => {
    BasicButton({
      onClick: controller.toggleYears, enabled: enabled && month !== null, contentDescription: title && `${title}, ${labels.chooseMonth}`,
      modifier: titleButton.attrs({ "aria-expanded": String(view !== "days") }).overrideWith(parts.title),
    }, () => {
      // A space without a width keeps the line while there is no title yet.
      Text(title || "\u200b", { style: Typography.titleSmall });
      Icon("M7 10l5 5 5-5", { size: 20, modifier: Modifier.rotate(view === "days" ? 0 : 180) });
    });
    Element("span", { modifier: Modifier.weight() });
    if (view !== "days") return;
    Arrow({ modifier: parts.arrow, label: labels.previousMonth, path: "M15 6l-6 6 6 6", enabled: enabled && month !== null && month > startOfMonth(min), onClick: () => controller.go(-1) });
    Arrow({
      modifier: parts.arrow, label: labels.nextMonth, path: "M9 6l6 6-6 6",
      enabled: enabled && month !== null && plusMonths(month, monthCount - 1) < startOfMonth(max), onClick: () => controller.go(1),
    });
  });
};

interface ArrowProps {
  label: string;
  path: string;
  enabled: boolean;
  onClick: () => void;
  modifier?: ModifierChain;
}
/** Stays in the Tab order at the first and the last month: a disabled button would lose the focus of who just pressed it. */
const Arrow = ({ label, path, enabled, onClick, modifier }: ArrowProps): void => {
  const off = enabled ? Modifier : Modifier.attr("aria-disabled", "true");
  IconButton({ contentDescription: label, onClick: () => { if (enabled) onClick(); }, modifier: off.then(modifier) }, () => {
    Icon(path, { modifier: Modifier.attr("data-k-cal-arrow", "") });
  });
};

interface YearsAndMonthsProps {
  controller: CalendarController;
  month: LocalDate | null;
  today: LocalDate | null;
  min: LocalDate;
  max: LocalDate;
  locale: string;
  labels: DateLabels;
  autofocus?: boolean;
  choice?: ModifierChain;
}
/** Takes the same room as the weeks. */
const YearsAndMonths = ({ controller, month, today, min, max, locale, labels, autofocus, choice }: YearsAndMonthsProps): void => {
  const now = today && datePartsOf(today);
  const shown = month && datePartsOf(month);
  Element("div", { modifier: Modifier.fillMaxWidth().height("calc(36px + 6 * var(--k-cal-day))") }, () => {
    if (!shown) return;
    if (controller.view.value === "years") {
      ChoiceList({
        label: labels.year, columns: 4, modifier: choice, selected: shown.year, current: now?.year ?? null, autofocus, onPick: controller.pickYear,
        choices: yearsFrom(min, max).map((year) => ({ value: year, text: plainNumber(year, locale), enabled: true })),
      });
      return;
    }
    const year = controller.year.value ?? shown.year;
    ChoiceList({
      label: `${labels.month}, ${plainNumber(year, locale)}`, columns: 3, modifier: choice, onPick: controller.pickMonth,
      selected: year === shown.year ? shown.month : null, current: year === now?.year ? now.month : null,
      choices: monthNames(locale, "short").map((text, i) => {
        const first = localDate(year, i + 1, 1);
        return { value: i + 1, text, enabled: endOfMonth(first) >= min && first <= max };
      }),
    });
  });
};
