import type { DateLabels } from "compose-typescript/date";

/** An app gives these once per language, through LocalDateLabels. */
export const dateLabels: Partial<DateLabels> = {
  previousMonth: "Previous month",
  nextMonth: "Next month",
  chooseMonth: "Choose month and year",
  year: "Year",
  month: "Month",
  rangeStart: "first day",
  rangeEnd: "last day",
  openCalendar: "Open calendar",
  hours: "Hours",
  minutes: "Minutes",
  dayPeriod: "AM or PM",
  useKeyboard: "Type the time",
  useDial: "Use the dial",
  problem: (problem, limit) => {
    if (problem === "too-early") return `Not before ${limit}`;
    if (problem === "too-late") return `Not after ${limit}`;
    return "This is not a date that can be chosen";
  },
};
