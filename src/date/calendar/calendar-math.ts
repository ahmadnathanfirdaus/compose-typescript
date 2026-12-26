import { isInRange, type DateRange } from "../date-range.ts";
import { datePartsOf, plusDays, plusMonths, plusWeeks, startOfMonth, startOfWeek, type LocalDate, type Weekday } from "../local-date.ts";

/** Every month gets six weeks, so the calendar never changes its height. */
const WEEKS = 6;

export interface CalendarDay {
  date: LocalDate;
  /** Belongs to the month before or after. */
  isOutside: boolean;
}
export const weeksOf = (month: LocalDate, firstDay: Weekday): CalendarDay[][] => {
  const first = startOfWeek(startOfMonth(month), firstDay);
  const own = month.slice(0, 7);
  return Array.from({ length: WEEKS }, (_, week) => Array.from({ length: 7 }, (_, day) => {
    const date = plusDays(first, week * 7 + day);
    return { date, isOutside: !date.startsWith(own) };
  }));
};

interface Key {
  key: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
}
/** Where a key moves to, or null when it means nothing in a calendar. */
export const moveByKey = (date: LocalDate, e: Key, { firstDay, rtl }: { firstDay: Weekday; rtl: boolean }): LocalDate | null => {
  if (e.ctrlKey || e.altKey || e.metaKey) return null;
  const forward = rtl ? -1 : 1;
  switch (e.key) {
    case "ArrowRight": return plusDays(date, forward);
    case "ArrowLeft": return plusDays(date, -forward);
    case "ArrowDown": return plusWeeks(date, 1);
    case "ArrowUp": return plusWeeks(date, -1);
    case "Home": return startOfWeek(date, firstDay);
    case "End": return plusDays(startOfWeek(date, firstDay), 6);
    case "PageDown": return plusMonths(date, e.shiftKey ? 12 : 1);
    case "PageUp": return plusMonths(date, e.shiftKey ? -12 : -1);
    default: return null;
  }
};

/** The same for a list in rows, such as the years. The result stays within the list. */
export const moveInRows = (at: number, key: string, { count, columns, rtl }: { count: number; columns: number; rtl: boolean }): number | null => {
  const forward = rtl ? -1 : 1;
  const steps: Record<string, number> = {
    ArrowRight: forward, ArrowLeft: -forward, ArrowDown: columns, ArrowUp: -columns, PageDown: columns * 5, PageUp: -columns * 5, Home: -count, End: count,
  };
  if (!Object.hasOwn(steps, key)) return null;
  const to = at + steps[key];
  if (key.startsWith("Arrow") && (to < 0 || to >= count)) return at;
  return Math.max(0, Math.min(count - 1, to));
};

/** What is chosen in a calendar. A range also has its two ends in `selected`. */
export interface CalendarMarks {
  selected: readonly LocalDate[];
  range?: DateRange;
}
/** How a day looks, as words for the CSS: "selected start". `pointed` is the day under the pointer or with the focus. */
export const lookOf = (date: LocalDate, { selected, range }: CalendarMarks, pointed: LocalDate | null): string => {
  const look: string[] = [];
  if (selected.includes(date)) look.push("selected");
  if (range?.start) {
    const isPreview = !range.end;
    const end = range.end ?? (pointed && pointed > range.start ? pointed : null);
    if (end && end !== range.start && isInRange(date, { start: range.start, end })) {
      look.push(date === range.start ? "start" : date === end ? "end" : "between");
      if (isPreview) look.push("preview");
    }
  }
  return look.join(" ");
};

export const yearsFrom = (min: LocalDate, max: LocalDate): number[] => {
  const [first, last] = [datePartsOf(min).year, datePartsOf(max).year];
  return Array.from({ length: Math.max(1, last - first + 1) }, (_, i) => first + i);
};
