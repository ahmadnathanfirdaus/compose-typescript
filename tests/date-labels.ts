import type { DateLabels } from "../src/ui/date/index.ts";

/** Words for the tests of the pickers. */
export const LABELS: DateLabels = {
  previousMonth: "Previous month", nextMonth: "Next month", chooseMonth: "Choose month and year", year: "Year", month: "Month", week: "Week",
  rangeStart: "first day", rangeEnd: "last day", openCalendar: "Open calendar", openClock: "Choose time", confirm: "OK", cancel: "Cancel",
  hours: "Hours", minutes: "Minutes", dayPeriod: "AM or PM", useKeyboard: "Type the time", useDial: "Use the dial", date: "Date", time: "Time",
  problem: (problem, limit) => `${problem} ${limit ?? ""}`.trim(),
};
