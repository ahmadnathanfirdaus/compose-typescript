import type { DateLabels } from "compose-typescript/ui/date";

/**
 * Words that the pickers cannot know. An app gives them once per language, through
 * LocalDateLabels.
 */
export const dateLabels: DateLabels = {
  previousMonth: "Previous month",
  nextMonth: "Next month",
  chooseMonth: "Choose month and year",
  year: "Year",
  month: "Month",
  week: "Week",
  rangeStart: "first day",
  rangeEnd: "last day",
  openCalendar: "Open the calendar",
  openClock: "Choose a time",
  confirm: "OK",
  cancel: "Cancel",
  hours: "Hours",
  minutes: "Minutes",
  dayPeriod: "AM or PM",
  useKeyboard: "Type the time",
  useDial: "Use the dial",
  date: "Date",
  time: "Time",
  problem: (problem, limit) =>
    ({
      unparsable: "This is not a date or time",
      "too-early": `Choose ${limit} or later`,
      "too-late": `Choose ${limit} or earlier`,
      unavailable: "This one is taken",
    })[problem],
};
