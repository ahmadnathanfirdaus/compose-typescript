import { describe, expect, it } from "vitest";
import {
  clipRange, coerceDateIn, datePartsOf, datesIn, dayOfWeek, daysBetween, daysInMonth, endOfMonth, extendRange, firstDayOfWeek, fromEpochDay, isInRange,
  isLeapYear, isLocalDate, isLocalDateTime, isLocalTime, isoWeekOf, lengthInDays, localDate, localDateFromIso, localDateOrNull, localDateTime,
  localDateTimeFromIso, localTime, localTimeFromIso, minutesBetween, monthAround, monthsBetween, plusDays, plusMinutes, plusMinutesOfDay, plusMonths, plusWeeks,
  plusYears, rangesOverlap, roundTime, startOfMonth, startOfWeek, toEpochDay, weekAround, yearsBetween, type LocalDate, type Weekday,
} from "../src/date/index.ts";
import { fallbackFirstDay } from "../src/date/week-start.ts";

const DAY = 86_400_000;
const FIRST = toEpochDay("1900-01-01");
const LAST = toEpochDay("2100-12-31");

describe("dates", () => {
  it("agrees with the calendar of the browser on every day from 1900 to 2100", () => {
    let mondays = 0;
    for (let day = FIRST; day <= LAST; day++) {
      const date = fromEpochDay(day);
      const utc = new Date(day * DAY);
      // One assertion per day would take seconds, so only what differs is reported.
      if (date !== utc.toISOString().slice(0, 10)) expect.fail(`${day} is ${date}`);
      if (toEpochDay(date) !== day) expect.fail(`${date} does not come back`);
      if (dayOfWeek(date) !== (utc.getUTCDay() || 7)) expect.fail(`${date} has the wrong weekday`);
      if (dayOfWeek(date) === 1) mondays++;
    }
    // 1 January 1900 was one.
    expect(mondays).toBe(Math.ceil((LAST - FIRST + 1) / 7));
  });

  it("knows leap years, also at the turn of a century", () => {
    expect([1900, 2000, 2023, 2024, 2100].map(isLeapYear)).toEqual([false, true, false, true, false]);
    expect([1900, 2000, 2023, 2024, 2100].map((year) => daysInMonth(year, 2))).toEqual([28, 29, 28, 29, 28]);
    expect(Array.from({ length: 12 }, (_, i) => daysInMonth(2025, i + 1))).toEqual([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
  });

  it("refuses days that do not exist", () => {
    expect(localDateOrNull(2025, 2, 29)).toBeNull();
    expect(localDateOrNull(2026, 13, 1)).toBeNull();
    expect(() => localDate(2100, 2, 29)).toThrow("There is no day 29 in month 2 of the year 2100.");
    for (const text of ["2026-2-1", "2026-02-30", "26-02-01", "2026-02-01T10:00", "", "0000-01-01"]) expect(localDateFromIso(text)).toBeNull();
    expect(localDateFromIso("2024-02-29")).toBe("2024-02-29");
    expect(() => datePartsOf("2026-13-01")).toThrow('"2026-13-01" is not a date.');
    expect([isLocalDate("2026-12-26"), isLocalDate("x"), isLocalDate(5)]).toEqual([true, false, false]);
  });

  it("adds days and weeks across months, years, and 29 February", () => {
    expect(plusDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(plusDays("2023-02-28", 1)).toBe("2023-03-01");
    expect(plusDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(plusDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(plusWeeks("2026-12-26", -52)).toBe("2025-12-27");
    expect(plusDays("0001-01-01", 0)).toBe("0001-01-01");
    expect(() => plusDays("0001-01-01", -1)).toThrow(RangeError);
  });

  it("keeps a month within its length, and never skips one", () => {
    expect(plusMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(plusMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(plusMonths("2026-03-31", -1)).toBe("2026-02-28");
    expect(plusMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(plusMonths("2026-01-15", -1)).toBe("2025-12-15");
    expect(plusMonths("2026-01-15", -25)).toBe("2023-12-15");
    expect(plusYears("2024-02-29", 1)).toBe("2025-02-28");
    expect(plusYears("2024-02-29", 4)).toBe("2028-02-29");
    for (let i = -1500; i <= 1500; i++) {
      const { year, month } = datePartsOf(plusMonths("2000-01-31", i));
      expect((year - 2000) * 12 + month - 1).toBe(i);
    }
  });

  it("counts days, months, and years between dates", () => {
    expect(daysBetween("2024-01-01", "2025-01-01")).toBe(366);
    expect(daysBetween("2026-12-26", "2026-12-25")).toBe(-1);
    expect(monthsBetween("2026-01-31", "2026-02-28")).toBe(0);
    expect(monthsBetween("2026-01-31", "2026-03-31")).toBe(2);
    expect(monthsBetween("2026-03-15", "2026-01-15")).toBe(-2);
    // An age.
    expect(yearsBetween("1990-12-27", "2026-12-26")).toBe(35);
    expect(yearsBetween("1990-12-26", "2026-12-26")).toBe(36);
    expect(yearsBetween("2004-02-29", "2025-02-28")).toBe(20);
    expect(yearsBetween("2004-02-29", "2025-03-01")).toBe(21);
    expect(yearsBetween("2026-12-26", "2026-01-01")).toBe(0);
  });

  it("finds the start of a week and the ends of a month", () => {
    // 26 December 2026 is a Saturday.
    expect(([1, 6, 7] as Weekday[]).map((first) => startOfWeek("2026-12-26", first))).toEqual(["2026-12-21", "2026-12-26", "2026-12-20"]);
    expect([startOfMonth("2024-02-10"), endOfMonth("2024-02-10")]).toEqual(["2024-02-01", "2024-02-29"]);
  });

  it("numbers weeks as in ISO 8601", () => {
    const week = (date: LocalDate) => { const w = isoWeekOf(date); return `${w.year}-${w.week}`; };
    expect(week("2027-01-01")).toBe("2026-53");
    expect(week("2026-12-26")).toBe("2026-52");
    expect(week("2024-12-30")).toBe("2025-1");
    expect(week("2021-01-03")).toBe("2020-53");
    expect(week("2021-01-04")).toBe("2021-1");
    expect(week("2026-01-01")).toBe("2026-1");
  });

  it("compares as text", () => {
    expect("2026-12-26" < "2027-01-01").toBe(true);
    expect(coerceDateIn("2026-12-26", "2027-01-01")).toBe("2027-01-01");
    expect(coerceDateIn("2026-12-26", null, "2026-01-01")).toBe("2026-01-01");
    expect(coerceDateIn("2026-12-26", "2026-01-01", "2026-12-31")).toBe("2026-12-26");
  });
});

describe("times", () => {
  it("reads and refuses", () => {
    expect(localTimeFromIso("19:30")).toBe("19:30");
    expect(localTimeFromIso("19:30:15.250")).toBe("19:30");
    for (const text of ["24:00", "9:30", "19:60", "19:30:61", ""]) expect(localTimeFromIso(text)).toBeNull();
    expect(() => localTime(24, 0)).toThrow("There is no time 24:0.");
    expect([isLocalTime("00:00"), isLocalTime("19:30:00")]).toEqual([true, false]);
  });

  it("adds minutes around midnight", () => {
    expect(plusMinutesOfDay("23:45", 30)).toBe("00:15");
    expect(plusMinutesOfDay("00:15", -30)).toBe("23:45");
    expect(plusMinutes("2026-12-31T23:45", 30)).toBe("2027-01-01T00:15");
    expect(plusMinutes("2024-03-01T00:15", -30)).toBe("2024-02-29T23:45");
    expect(minutesBetween("2026-12-26T19:30", "2026-12-27T01:00")).toBe(330);
  });

  it("rounds to a step without leaving the day", () => {
    expect(roundTime("19:07", 15)).toBe("19:00");
    expect(roundTime("19:08", 15)).toBe("19:15");
    expect(roundTime("23:59", 15)).toBe("23:45");
  });

  it("reads a date with a time, but not one with a time zone", () => {
    expect(localDateTimeFromIso("2026-12-26T19:30")).toBe("2026-12-26T19:30");
    expect(localDateTimeFromIso("2026-12-26T19:30:00")).toBe("2026-12-26T19:30");
    for (const text of ["2026-12-26T19:30Z", "2026-12-26T19:30:00+07:00", "2026-12-26", "2026-02-30T10:00"]) expect(localDateTimeFromIso(text)).toBeNull();
    expect(localDateTime("2026-12-26", "19:30")).toBe("2026-12-26T19:30");
    expect(isLocalDateTime("2026-12-26T19:30:00")).toBe(false);
  });
});

describe("ranges", () => {
  const christmas = { start: "2026-12-24", end: "2026-12-26" } as const;

  it("counts both ends", () => {
    expect(lengthInDays(christmas)).toBe(3);
    expect(datesIn(christmas)).toEqual(["2026-12-24", "2026-12-25", "2026-12-26"]);
    expect([isInRange("2026-12-26", christmas), isInRange("2026-12-27", christmas), isInRange("2026-12-25", { start: "2026-12-24", end: null })]).toEqual([true, false, false]);
    expect(rangesOverlap(christmas, { start: "2026-12-26", end: "2027-01-01" })).toBe(true);
    expect(rangesOverlap(christmas, { start: "2026-12-27", end: "2027-01-01" })).toBe(false);
  });

  it("is cut off at the limits", () => {
    expect(clipRange(christmas, "2026-12-25", "2026-12-25")).toEqual({ start: "2026-12-25", end: "2026-12-25" });
    expect(clipRange(christmas, "2026-12-27")).toBeNull();
  });

  it("finds the week and the month around a day", () => {
    expect(weekAround("2026-12-26", 1)).toEqual({ start: "2026-12-21", end: "2026-12-27" });
    expect(weekAround("2026-12-26", 7)).toEqual({ start: "2026-12-20", end: "2026-12-26" });
    expect(monthAround("2024-02-10")).toEqual({ start: "2024-02-01", end: "2024-02-29" });
  });

  it("grows click by click", () => {
    const one = extendRange({ start: null, end: null }, "2026-12-24");
    expect(one).toEqual({ start: "2026-12-24", end: null });
    expect(extendRange(one, "2026-12-26")).toEqual(christmas);
    expect(extendRange(one, "2026-12-24")).toEqual({ start: "2026-12-24", end: "2026-12-24" });
    expect(extendRange(one, "2026-12-20")).toEqual({ start: "2026-12-20", end: null });
    expect(extendRange(christmas, "2026-12-25")).toEqual({ start: "2026-12-25", end: null });
    const isFree = (date: LocalDate) => date !== "2026-12-25";
    expect(extendRange(one, "2026-12-26", isFree)).toEqual({ start: "2026-12-26", end: null });
  });
});

describe("the first day of the week", () => {
  it("follows the region", () => {
    expect(["id", "en-US", "en-GB", "de", "ja", "ar", "ar-EG", "fr", "pt-BR"].map(firstDayOfWeek)).toEqual([7, 7, 1, 1, 7, 6, 6, 1, 7]);
  });

  it("is the same in browsers that do not know it", () => {
    const regions = ["ID", "US", "GB", "DE", "JP", "EG", "FR", "BR", "IN", "IR", "SA", "AU", "MV", "CN", "KR", "SG", "TR", "NL"];
    const different = regions.filter((region) => fallbackFirstDay(region) !== firstDayOfWeek(`und-${region}`));
    // Unicode moved Australia and China back and forth between versions.
    expect(different.filter((region) => region !== "AU" && region !== "CN")).toEqual([]);
  });
});
