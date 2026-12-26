import { visuallyHidden, key, Modifier, Element, type Content, type ModifierChain } from "../../../framework.ts";
import { weekdayNames, formatDate, datePartsOf, dayOfWeek, isoWeekOf, plainNumber, type LocalDate, type Weekday } from "../../../date/index.ts";
import type { CalendarController } from "./calendar-controller.ts";
import { lookOf, weeksOf, type CalendarDay, type CalendarMarks } from "./calendar-math.ts";

/** What is known about a day when it is drawn. */
export interface CalendarDayState {
  isSelected: boolean;
  /** Between the first and the last day of a range, or one of them. */
  isInRange: boolean;
  isToday: boolean;
  /** Belongs to the month before or after. */
  isOutside: boolean;
  isEnabled: boolean;
}

export interface MonthTableProps {
  controller: CalendarController;
  /** null shows empty cells of the same size. */
  month: LocalDate | null;
  title: string;
  locale: string;
  firstDay: Weekday;
  today: LocalDate | null;
  marks: CalendarMarks;
  canPick: (date: LocalDate) => boolean;
  /** The name of the column with week numbers, or undefined for no such column. */
  weekLabel?: string;
  showOutsideDates?: boolean;
  isMultiple?: boolean;
  autofocus?: boolean;
  /** Words after the date for screen readers. */
  describe?: (date: LocalDate) => string | undefined;
  dayContent?: (date: LocalDate) => void;
  dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined;
  parts?: { readonly weekday?: ModifierChain; readonly day?: ModifierChain };
}

export const MonthTable = (p: MonthTableProps): void => {
  const { controller, month, locale, firstDay } = p;
  const focused = controller.focused.value;
  const weeks = weeksOf(month ?? "2024-01-01", firstDay);
  const inMonth = (date: LocalDate | null | undefined) => Boolean(date && month && date.startsWith(month.slice(0, 7)));
  const stop = [focused, ...p.marks.selected, p.today].find(inMonth)
    ?? weeks.flat().find((d) => !d.isOutside && p.canPick(d.date))?.date ?? month;
  // Only a range that is not finished depends on where the pointer is.
  const pointed = p.marks.range?.start && !p.marks.range.end ? controller.hovered.value ?? focused : null;

  Element("table", {
    attrs: { role: "grid", "aria-label": p.title, "aria-multiselectable": p.isMultiple ? "true" : null, "aria-busy": month ? null : "true" },
    on: controller.tableEvents,
  }, () => {
    Element("thead", {}, () => WeekdayRow(locale, firstDay, p.weekLabel, p.parts?.weekday));
    // New cells for another month: a screen reader then also reads the day when it is in the same place as the one before.
    key(month ?? "", () => Element("tbody", {}, () => {
      for (const week of weeks) {
        key(week[0].date, () => Element("tr", {}, () => {
          if (p.weekLabel !== undefined) WeekNumber(month && week, p.weekLabel, locale, Boolean(p.showOutsideDates));
          for (const { date, isOutside } of week) {
            key(date, () => {
              if (!month || (isOutside && !p.showOutsideDates)) return Element("td");
              const isStop = !isOutside && date === stop;
              const look = isOutside ? "" : lookOf(date, p.marks, pointed);
              const [isToday, enabled] = [date === p.today, p.canPick(date)];
              const own = p.dayModifier?.(date, { isSelected: look.includes("selected"), isInRange: /start|between|end/.test(look), isToday, isOutside, isEnabled: enabled });
              Day({
                date, isOutside, isStop, locale,
                look, isToday, enabled, modifier: (p.parts?.day ?? Modifier).overrideWith(own), description: p.describe?.(date),
                autofocus: Boolean(p.autofocus && isStop),
              }, p.dayContent);
            });
          }
        }));
      }
    }));
  });
};

const weekColumn = Modifier.width(32);
const WeekdayRow = (locale: string, firstDay: Weekday, weekLabel: string | undefined, modifier: ModifierChain | undefined): void => {
  const [short, long] = [weekdayNames(locale, "short", firstDay), weekdayNames(locale, "long", firstDay)];
  Element("tr", {}, () => {
    if (weekLabel !== undefined) Element("th", { modifier: weekColumn, attrs: { scope: "col" } }, () => Element("span", { modifier: visuallyHidden, text: weekLabel }));
    short.forEach((name, i) => key(i, () => {
      Element("th", { modifier, attrs: { scope: "col", "aria-label": long[i] }, text: name });
    }));
  });
};

/** A week that starts on Sunday has the number of its Thursday, so of most of its days. */
const WeekNumber = (week: CalendarDay[] | null, label: string, locale: string, showOutside: boolean): void => {
  if (!week || (!showOutside && week.every((d) => d.isOutside))) return Element("th");
  const thursday = week.find(({ date }) => dayOfWeek(date) === 4)!;
  const number = plainNumber(isoWeekOf(thursday.date).week, locale);
  Element("th", { attrs: { scope: "row", "aria-label": `${label} ${number}` }, text: number });
};

interface DayProps {
  date: LocalDate;
  isOutside: boolean;
  isStop: boolean;
  isToday: boolean;
  enabled: boolean;
  look: string;
  locale: string;
  description?: string;
  autofocus: boolean;
  modifier: ModifierChain;
}
const autofocused = Modifier.attr("autofocus", true);
const Day = (p: DayProps, content?: (date: LocalDate) => void): void => {
  const { date, locale } = p;
  const name = formatDate(date, locale, "full");
  const extra: Content | undefined = content && (() => content(date));
  Element("td", {
    modifier: p.autofocus ? autofocused : undefined,
    attrs: {
      role: "gridcell", tabindex: p.isStop ? 0 : -1, "data-date": date, "data-k-look": p.look || null, "data-outside": p.isOutside,
      "aria-label": p.description ? `${name}, ${p.description}` : name, "aria-selected": String(p.look.includes("selected") || p.look.includes("between")),
      "aria-current": p.isToday ? "date" : null, "aria-disabled": p.enabled ? null : "true",
    },
  }, () => {
    Element("span", { modifier: p.modifier, attrs: { "data-k-day": "" }, text: plainNumber(datePartsOf(date).day, locale) });
    if (extra) Element("span", { attrs: { "data-k-day-extra": "", "aria-hidden": "true" } }, extra);
  });
};
