import { LocalDateLabels, type DateLabels, type DateProblem } from "../../date/index.ts";
import { onlyGiven } from "../form/control-message.ts";

const PROBLEMS: Record<DateProblem, (limit: string | null) => string> = {
  unparsable: () => "Check how it is written", "too-early": (limit) => `Not before ${limit}`, "too-late": (limit) => `Not after ${limit}`, unavailable: () => "This one cannot be chosen",
};
const ENGLISH: DateLabels = {
  previousMonth: "Previous month", nextMonth: "Next month", chooseMonth: "Choose month and year", year: "Year", month: "Month", week: "Week", rangeStart: "Start", rangeEnd: "End",
  openCalendar: "Choose date", openClock: "Choose time", confirm: "OK", cancel: "Cancel", hours: "Hours", minutes: "Minutes", dayPeriod: "AM or PM", useKeyboard: "Type the time", useDial: "Use the clock",
  date: "Date", time: "Time", problem: (problem, limit) => PROBLEMS[problem](limit),
};
/** Internal: words given to one component, then those of the app from LocalDateLabels, and the rest in English. */
export const dateWords = (own: Partial<DateLabels> | undefined): DateLabels => ({ ...ENGLISH, ...onlyGiven(LocalDateLabels.current), ...onlyGiven(own ?? {}) });
