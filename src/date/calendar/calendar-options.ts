import type { ModifierChain } from "../../style/modifier.ts";
import type { DateLabels } from "../date-labels.ts";
import type { DateLimits } from "../date-limits.ts";
import type { LocalDate, Weekday } from "../local-date.ts";
import type { CalendarDayState } from "./month-table.ts";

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
  /** For one day, e.g. a color for a holiday. It belongs to the box around the number. */
  dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined;
  /** Height of a day in px, at least 44. More makes room for dayContent. */
  dayHeight?: number;
  /** "years" begins with the list of years, which is the quickest way to a birthday. */
  initialView?: "days" | "years";
  /** Words for this calendar alone. Those of the whole app come from `LocalDateLabels`. */
  labels?: Partial<DateLabels>;
}
