import { key } from "../../runtime/composer.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { LocalLocale } from "../../i18n/locale.ts";
import { Alignment } from "../../style/arrangement.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Typography } from "../../style/theme.ts";
import { IconButton } from "../../ui/button/button.ts";
import { Pressable } from "../../ui/content/pressable.ts";
import { stateLayer } from "../../ui/content/state-layer.ts";
import { Element, type WithModifier } from "../../ui/element.ts";
import { Column, Row } from "../../ui/layout/flex.ts";
import { Announcement } from "../../ui/loading/announcement.ts";
import { Icon } from "../../ui/media/media.ts";
import { Text } from "../../ui/text/text.ts";
import { dateProblem, type DateLimits } from "../date-limits.ts";
import { monthNames } from "../date-names.ts";
import { formatDate, formatDateRange } from "../format-date.ts";
import { rememberDateLabels, type DateLabels } from "../labels.ts";
import { coerceDateIn, datePartsOf, endOfMonth, localDate, plusMonths, startOfMonth, type LocalDate, type Weekday } from "../local-date.ts";
import { plainNumber } from "../native-digits.ts";
import type { DisplayedMonth } from "../picker-state.ts";
import { rememberToday } from "../today.ts";
import { firstDayOfWeek } from "../week-start.ts";
import { useCalendarCss } from "./calendar-css.ts";
import { CalendarController, type CalendarSnapshot } from "./calendar-controller.ts";
import { yearsFrom, type CalendarMarks } from "./calendar-math.ts";
import { ChoiceList } from "./choice-list.ts";
import { MonthTable } from "./month-table.ts";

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
  /** Height of a day in px, at least 44. More makes room for dayContent. */
  dayHeight?: number;
  /** "years" begins with the list of years, which is the quickest way to a birthday. */
  initialView?: "days" | "years";
  labels?: Partial<DateLabels>;
}

export interface CalendarProps extends CalendarOptions, WithModifier {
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
}

/** The years to choose from when the app sets no limits. */
const EARLIEST: LocalDate = "1900-01-01";
const LATEST: LocalDate = "2100-12-31";

const titleButton = Modifier.css({ display: "inline-flex", "align-items": "center", gap: "4px", "text-align": "start" })
  .heightIn({ min: 44 }).padding({ horizontal: 12, vertical: 8 }).borderRadius(8);
const secondMonth = Modifier.css({ display: "none" }).md((m) => m.css({ display: "block" }));

export const Calendar = (p: CalendarProps): void => {
  useCalendarCss();
  const { marks, display, min = EARLIEST, max = LATEST, monthCount = 1, enabled = true, isSelectable } = p;
  const locale = p.locale ?? LocalLocale.current;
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
    modifier: Modifier.fillMaxWidth().css({ "max-width": monthCount === 1 ? "352px" : "704px" }).alpha(enabled ? 1 : 0.5)
      .then(p.dayHeight ? Modifier.style({ "--k-cal-day": `${p.dayHeight}px` }) : undefined)
      .attrs({ role: "group", "aria-label": p.label, "data-k-cal": "" }).ref(controller.root).then(p.modifier),
  }, () => {
    Header({ controller, title: month ? titleOf(month) : "", month, monthCount, min, max, enabled, labels });
    if (view !== "days") {
      YearsAndMonths({ controller, month, today, min, max, locale, labels, autofocus: p.autofocus });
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
              isMultiple: p.isMultiple, autofocus: p.autofocus && i === 0, dayContent: p.dayContent,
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
}
const Header = ({ controller, title, month, monthCount, min, max, enabled, labels }: HeaderProps): void => {
  const view = controller.view.value;
  Row({ modifier: Modifier.fillMaxWidth().heightIn({ min: 44 }), verticalAlignment: Alignment.CenterVertically }, () => {
    Pressable({
      onClick: controller.toggleYears, enabled: enabled && month !== null, contentDescription: title && `${title}, ${labels.chooseMonth}`,
      modifier: titleButton.then(stateLayer(enabled)).attrs({ "aria-expanded": String(view !== "days") }),
    }, () => {
      // A space without a width keeps the line while there is no title yet.
      Text(title || "\u200b", { style: Typography.titleSmall });
      Icon("M7 10l5 5 5-5", { size: 20, modifier: Modifier.rotate(view === "days" ? 0 : 180) });
    });
    Element("span", { modifier: Modifier.weight() });
    if (view !== "days") return;
    Arrow({ label: labels.previousMonth, path: "M15 6l-6 6 6 6", enabled: enabled && month !== null && month > startOfMonth(min), onClick: () => controller.go(-1) });
    Arrow({
      label: labels.nextMonth, path: "M9 6l6 6-6 6",
      enabled: enabled && month !== null && plusMonths(month, monthCount - 1) < startOfMonth(max), onClick: () => controller.go(1),
    });
  });
};

interface ArrowProps {
  label: string;
  path: string;
  enabled: boolean;
  onClick: () => void;
}
/** Stays in the Tab order at the first and the last month: a disabled button would lose the focus of who just pressed it. */
const Arrow = ({ label, path, enabled, onClick }: ArrowProps): void => {
  const off: ModifierChain | undefined = enabled ? undefined : Modifier.attr("aria-disabled", "true").alpha(0.4).css({ cursor: "not-allowed" });
  IconButton({ contentDescription: label, onClick: () => { if (enabled) onClick(); }, modifier: off }, () => {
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
}
/** Takes the same room as the weeks. */
const YearsAndMonths = ({ controller, month, today, min, max, locale, labels, autofocus }: YearsAndMonthsProps): void => {
  const now = today && datePartsOf(today);
  const shown = month && datePartsOf(month);
  Element("div", { modifier: Modifier.fillMaxWidth().height("calc(36px + 6 * var(--k-cal-day))") }, () => {
    if (!shown) return;
    if (controller.view.value === "years") {
      ChoiceList({
        label: labels.year, columns: 4, selected: shown.year, current: now?.year ?? null, autofocus, onPick: controller.pickYear,
        choices: yearsFrom(min, max).map((year) => ({ value: year, text: plainNumber(year, locale), enabled: true })),
      });
      return;
    }
    const year = controller.year.value ?? shown.year;
    ChoiceList({
      label: `${labels.month}, ${plainNumber(year, locale)}`, columns: 3, onPick: controller.pickMonth,
      selected: year === shown.year ? shown.month : null, current: year === now?.year ? now.month : null,
      choices: monthNames(locale, "short").map((text, i) => {
        const first = localDate(year, i + 1, 1);
        return { value: i + 1, text, enabled: endOfMonth(first) >= min && first <= max };
      }),
    });
  });
};
