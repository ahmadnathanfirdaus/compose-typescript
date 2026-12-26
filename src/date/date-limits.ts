import type { LocalDate } from "./local-date.ts";
import type { LocalTime } from "./local-time.ts";

/** Why something that was typed is not accepted. */
export type DateProblem = "unparsable" | "too-early" | "too-late" | "unavailable";

export interface DateLimits {
  /** The first date that can be chosen. */
  min?: LocalDate;
  /** The last one. */
  max?: LocalDate;
  /** false for dates that cannot be chosen, such as weekends or full days. Only asked about dates within the limits. */
  isSelectable?: (date: LocalDate) => boolean;
}
export const dateProblem = (date: LocalDate, { min, max, isSelectable }: DateLimits): DateProblem | null =>
  min && date < min ? "too-early" : max && date > max ? "too-late" : isSelectable && !isSelectable(date) ? "unavailable" : null;

export interface TimeLimits {
  /** The first time that can be chosen. It has to be earlier than `max`: a span over midnight is not supported. */
  min?: LocalTime;
  /** The last one. */
  max?: LocalTime;
  /** Only minutes that are a multiple of this, such as 15. */
  minuteStep?: number;
}
export const timeProblem = (time: LocalTime, { min, max, minuteStep = 1 }: TimeLimits): DateProblem | null =>
  min && time < min ? "too-early" : max && time > max ? "too-late" : Number(time.slice(3)) % minuteStep ? "unavailable" : null;
