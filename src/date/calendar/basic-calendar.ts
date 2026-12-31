import { BasicButton } from "../../basic/choice/button.ts";
import { BasicText } from "../../basic/text/basic-text.ts";
import { FormValue } from "../../basic/text/form-value.ts";
import { Announcement } from "../../foundation/announcement.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { Column, Row } from "../../foundation/layout/flex.ts";
import { visibleIn } from "../../foundation/visible-in.ts";
import { rememberLocale } from "../../i18n/locale.ts";
import { key } from "../../runtime/composer.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { rememberDateLabels, type DateLabels } from "../date-labels.ts";
import { dateProblem } from "../date-limits.ts";
import { monthNames, type NameStyle } from "../date-names.ts";
import { formatDate, formatDateRange } from "../format-date.ts";
import { coerceDateIn, datePartsOf, endOfMonth, localDate, plusMonths, startOfMonth, type LocalDate } from "../local-date.ts";
import { plainNumber } from "../native-digits.ts";
import { rememberToday } from "../today.ts";
import { firstDayOfWeek } from "../week-start.ts";
import { CalendarController, type CalendarSnapshot } from "./calendar-controller.ts";
import { useCalendarCss } from "./calendar-css.ts";
import { yearsFrom } from "./calendar-math.ts";
import type { CalendarOptions } from "./calendar-options.ts";
import type { CalendarSelection } from "./calendar-selection.ts";
import { ChoiceList } from "./choice-list.ts";
import { MonthTable } from "./month-table.ts";

/** A button above the days, as options for BasicButton or for that of a design system. */
export interface CalendarButton {
  /** Its name for screen readers. */
  contentDescription: string;
  onClick: () => void;
  enabled: boolean;
  /** Belongs on the button. An arrow at the first or the last month is `aria-disabled` and stays in the Tab order, or it would lose the focus of who just pressed it. */
  modifier: ModifierChain;
}
/** What is above the days. */
export interface CalendarHeader {
  /** e.g. "December 2026", or "December 2026 – January 2027". Empty until the clock can be read, so leave room for it. */
  title: string;
  /** Years or months take the place of the days. */
  isChoosing: boolean;
  /** Opens the list of years, and closes it. */
  titleButton: CalendarButton;
  /** null while there are no days to go away from. */
  previous: CalendarButton | null;
  next: CalendarButton | null;
}

export interface BasicCalendarProps extends CalendarOptions, WithModifier {
  /** What the date is for, e.g. "Birthday". Names the calendar for screen readers. */
  label: string;
  /** What is chosen: from rememberDateSelection(), rememberMultipleDateSelection(), or rememberDateRangeSelection(). */
  selection: CalendarSelection;
  /** Two months next to each other, from 768px on. Narrower screens always show one. */
  months?: 1 | 2;
  enabled?: boolean;
  /** The day that is marked as today. Known already, so the calendar is complete the first time it is drawn. */
  today?: LocalDate | null;
  /** Takes the focus when the dialog or popup around it opens. */
  autofocus?: boolean;
  /** Sends every chosen date with the form around it, as "2026-12-26". A range is sent as `${name}-start` and `${name}-end`. */
  name?: string;
  /** Draws what is above the days. Three buttons with their names by default. */
  header?: (header: CalendarHeader) => void;
  /** Draws the name of each month when there are two of them. Screen readers know it already. */
  monthTitle?: (title: string) => void;
  /** For the row with one or two months. */
  monthsModifier?: ModifierChain;
  /** For the names of the weekdays. */
  weekdayModifier?: ModifierChain;
  /** How they are written: "Sun", or "S" with "narrow". Screen readers always get the long name. "short" by default. */
  weekdayStyle?: NameStyle;
  /** For the box with the years or the months to choose from. It should take the same room as the weeks. */
  choicesModifier?: ModifierChain;
  /** For every year and every month in it. */
  choiceModifier?: ModifierChain;
  /** How many years are next to each other. 4 by default. */
  yearsPerRow?: number;
  /** 3 by default. */
  monthsPerRow?: number;
}

/** The years to choose from when the app sets no limits. */
const EARLIEST: LocalDate = "1900-01-01";
const LATEST: LocalDate = "2100-12-31";
const secondMonth = Modifier.css({ display: "none" }).md((m) => m.css({ display: "block" }));
const monthName = (month: LocalDate, locale: string) => formatDate(month, locale, { month: "long", year: "numeric" });

/**
 * A calendar without a look, for one date, several, or a range. It has the keys that people know from other calendars: arrows for days
 * and weeks, Page Up and Page Down for months, with Shift for years, Home and End for the week.
 *
 *   const selection = rememberDateSelection({ value: date.value, onValueChange: (next) => (date.value = next) });
 *   BasicCalendar({ label: "Delivery", selection, labels, dayModifier: (_, { isSelected }) => (isSelected ? chosen : undefined) });
 *
 * Every day is a cell with `aria-selected`, `aria-current="date"` for today, and `aria-disabled`, for rules of a design system. The
 * number in it has data-k-day, and data-k-look of the cell says "selected", "start", "between", "end", and "preview". After somebody went to
 * another month, `data-k-came-from` of the calendar says "next" or "previous", so that the weeks can slide in.
 */
export const BasicCalendar = (p: BasicCalendarProps): void => {
  useCalendarCss();
  const { selection, min = EARLIEST, max = LATEST, months: monthCount = 1, enabled = true, isSelectable } = p;
  const { display, marks } = selection;
  const locale = p.locale ?? rememberLocale();
  const firstDay = p.firstDay ?? firstDayOfWeek(locale);
  const labels = rememberDateLabels("BasicCalendar", p.labels, ["previousMonth", "nextMonth", "chooseMonth", "year", "month", ...(p.showWeekNumbers ? ["week" as const] : [])]);
  const today = p.today === undefined ? rememberToday(p.timeZone) : p.today;

  const shown = display.displayedMonth ?? marks.selected[0] ?? today;
  const month = shown && startOfMonth(coerceDateIn(shown, startOfMonth(min), max));
  const titleOf = (first: LocalDate, months: 1 | 2) => (months === 1 ? monthName(first, locale)
    : formatDateRange({ start: first, end: plusMonths(first, 1) }, locale, { month: "long", year: "numeric" }));

  const latest = rememberUpdatedState<CalendarSnapshot>({ display, month, monthCount, min, max, firstDay, enabled, onPick: selection.onPick, titleOf });
  const controller = remember(() => {
    const created = new CalendarController(latest);
    if (p.initialView) created.view.value = p.initialView;
    return created;
  });
  const isChoosing = controller.view.value !== "days";

  const canPick = (date: LocalDate) => enabled && (selection.canPick?.(date) ?? true) && dateProblem(date, { min: p.min, max: p.max, isSelectable }) === null;
  const describe = (date: LocalDate) => {
    const { start, end } = marks.range ?? {};
    const words = [date === start && labels.rangeStart, date === end && labels.rangeEnd, p.dayDescription?.(date)].filter(Boolean);
    return words.length ? words.join(", ") : undefined;
  };

  Column({
    modifier: Modifier.fillMaxWidth().then(p.dayHeight ? Modifier.style({ "--k-cal-day": `${p.dayHeight}px` }).attr("data-k-cal-tall", "") : undefined)
      .attrs({ role: "group", "aria-label": p.label, "data-k-cal": "", "data-k-came-from": controller.cameFrom.value ?? undefined }).ref(controller.root).overrideWith(p.modifier),
  }, () => {
    /** The same above the days for one month or for two: what is above them says which month or months there are, and how far the arrow leads. */
    const drawHeader = (months: 1 | 2): void => {
      const title = month ? titleOf(month, months) : "";
      const canGo = enabled && month !== null;
      (p.header ?? PlainHeader)({
        title, isChoosing,
        titleButton: { contentDescription: title && `${title}, ${labels.chooseMonth}`, onClick: controller.toggleYears, enabled: canGo, modifier: Modifier.attr("aria-expanded", String(isChoosing)) },
        previous: isChoosing ? null : arrow(labels.previousMonth, canGo && month > startOfMonth(min), () => controller.go(-1)),
        next: isChoosing ? null : arrow(labels.nextMonth, canGo && plusMonths(month, months - 1) < startOfMonth(max), () => controller.go(1)),
      });
    };
    if (monthCount === 1) drawHeader(1);
    else {
      // Both are in the HTML and CSS shows the one that fits, so the exported page is right before JavaScript runs: one month below
      // 768px, where the second is hidden, and two from there.
      Element("div", { modifier: Modifier.fillMaxWidth().then(visibleIn({ from: "md", display: "block" })) }, () => drawHeader(2));
      Element("div", { modifier: Modifier.fillMaxWidth().then(visibleIn({ until: "md", display: "block" })) }, () => drawHeader(1));
    }
    if (isChoosing) YearsAndMonths({ p, controller, month, today, min, max, locale, labels });
    else {
      Row({ modifier: Modifier.fillMaxWidth().then(p.monthsModifier) }, () => {
        for (let i = 0; i < monthCount; i++) {
          const own = month && plusMonths(month, i);
          key(i, () => Element("div", { modifier: (i ? secondMonth : Modifier).css({ flex: "1 1 0", "min-width": "0" }) }, () => {
            const name = own ? monthName(own, locale) : "";
            if (monthCount > 1) p.monthTitle?.(name);
            MonthTable({
              controller, month: own, title: name, locale, firstDay, today, marks, canPick, describe,
              weekLabel: p.showWeekNumbers ? labels.week : undefined, showOutsideDates: p.showOutsideDates && monthCount === 1,
              isMultiple: selection.isMultiple, autofocus: p.autofocus && i === 0, dayContent: p.dayContent, dayModifier: p.dayModifier, weekdayModifier: p.weekdayModifier, weekdayStyle: p.weekdayStyle,
            });
          }));
        }
      });
    }
    Announcement(controller.announcement.value);
  });
  if (!p.name) return;
  if (marks.range) {
    FormValue(`${p.name}-start`, marks.range.start);
    FormValue(`${p.name}-end`, marks.range.end);
  } else if (selection.isMultiple) for (const date of marks.selected) key(date, () => FormValue(p.name, date));
  else FormValue(p.name, marks.selected[0] ?? null);
};

const arrow = (contentDescription: string, isOn: boolean, onClick: () => void): CalendarButton => ({
  contentDescription, enabled: true, onClick: () => { if (isOn) onClick(); }, modifier: isOn ? Modifier : Modifier.attr("aria-disabled", "true"),
});

const PlainHeader = ({ title, titleButton, previous, next }: CalendarHeader): void => {
  Row({ modifier: Modifier.fillMaxWidth() }, () => {
    if (previous) BasicButton(previous, () => BasicText(previous.contentDescription));
    // A space without a width keeps the line while there is no title yet.
    BasicButton(titleButton, () => BasicText(title || "\u200b"));
    if (next) BasicButton(next, () => BasicText(next.contentDescription));
  });
};

interface YearsAndMonthsProps {
  p: BasicCalendarProps;
  controller: CalendarController;
  month: LocalDate | null;
  today: LocalDate | null;
  min: LocalDate;
  max: LocalDate;
  locale: string;
  labels: DateLabels;
}
const YearsAndMonths = ({ p, controller, month, today, min, max, locale, labels }: YearsAndMonthsProps): void => {
  const now = today && datePartsOf(today);
  const shown = month && datePartsOf(month);
  Element("div", { modifier: Modifier.fillMaxWidth().height("20rem").overrideWith(p.choicesModifier) }, () => {
    if (!shown) return;
    if (controller.view.value === "years") {
      ChoiceList({
        label: labels.year, columns: p.yearsPerRow ?? 4, modifier: p.choiceModifier, selected: shown.year, current: now?.year ?? null, autofocus: p.autofocus, onPick: controller.pickYear,
        choices: yearsFrom(min, max).map((year) => ({ value: year, text: plainNumber(year, locale), enabled: true })),
      });
      return;
    }
    const year = controller.year.value ?? shown.year;
    ChoiceList({
      label: `${labels.month}, ${plainNumber(year, locale)}`, columns: p.monthsPerRow ?? 3, modifier: p.choiceModifier, onPick: controller.pickMonth,
      selected: year === shown.year ? shown.month : null, current: year === now?.year ? now.month : null,
      choices: monthNames(locale, "short").map((text, i) => {
        const first = localDate(year, i + 1, 1);
        return { value: i + 1, text, enabled: endOfMonth(first) >= min && first <= max };
      }),
    });
  });
};
