import { describe, expect, it } from "vitest";
import {
  dayPeriodNames, formatDate, formatDateRange, formatDateTime, formatDateTimeRange, formatTime, fromEpochDay, monthNames, parseDate, parseTime, timeOfMinute,
  toEpochDay, usesHour12, weekdayNames, type DateFormat,
} from "../src/date/index.ts";
import { toAsciiDigits, twoDigits } from "../src/date/native-digits.ts";
import { readTypedDate } from "../src/date/parse-date.ts";

const LOCALES = ["id", "en-US", "en-GB", "de", "ja", "ar", "ar-EG", "fr", "es", "pt-BR", "nl", "tr", "ru", "hi", "ko", "zh-CN", "th", "vi", "he", "fa", "pl", "ar-LB"];

describe("writing", () => {
  it("follows the language", () => {
    const all = (locale: string) => (["numeric", "medium", "long", "full"] as const).map((format) => formatDate("2026-12-26", locale, format));
    expect(all("id")).toEqual(["26/12/2026", "26 Des 2026", "26 Desember 2026", "Sabtu, 26 Desember 2026"]);
    expect(all("en-US")).toEqual(["12/26/2026", "Dec 26, 2026", "December 26, 2026", "Saturday, December 26, 2026"]);
    expect(all("de")).toEqual(["26.12.2026", "26. Dez. 2026", "26. Dezember 2026", "Samstag, 26. Dezember 2026"]);
    expect(all("ja")).toEqual(["2026/12/26", "2026年12月26日", "2026年12月26日", "2026年12月26日土曜日"]);
    expect(formatDate("2026-12-26", "ar-EG", "long")).toBe("٢٦ ديسمبر ٢٠٢٦");
  });

  it("always uses the calendar with January and December", () => {
    expect(formatDate("2026-12-26", "ar-SA", "numeric")).toContain("٢٠٢٦");
    expect(formatDate("2026-12-26", "th", "numeric")).toBe("26/12/2026");
    expect(formatDate("2026-12-26", "fa", { year: "numeric" })).toBe("۲۰۲۶");
  });

  it("does not depend on the time zone, not even at the ends of a year", () => {
    expect(formatDate("2026-01-01", "en-GB")).toBe("1 January 2026");
    expect(formatDate("2026-12-31", "en-GB")).toBe("31 December 2026");
    expect(formatDate("1900-01-01", "en-GB")).toBe("1 January 1900");
  });

  it("writes times with ordinary spaces, so every browser gives the same text", () => {
    expect([formatTime("19:30", "id"), formatTime("19:30", "en-US"), formatTime("07:05", "de"), formatTime("00:00", "en-US")]).toEqual(["19.30", "7:30 PM", "07:05", "12:00 AM"]);
    expect([formatTime("00:05", "en-US", { hour12: false }), formatTime("19:30", "id", { hour12: true })]).toEqual(["00:05", "7.30 PM"]);
    expect(formatDateTime("2026-12-26T19:30", "en-US")).toBe("December 26, 2026 at 7:30 PM");
  });

  it("leaves out what both ends share", () => {
    expect(formatDateRange({ start: "2026-12-26", end: "2026-12-28" }, "id")).toBe("26–28 Desember 2026");
    expect(formatDateTimeRange("2026-12-26T19:00", "2026-12-26T21:30", "en-US", { date: "medium" })).toBe("Dec 26, 2026, 7:00 – 9:30 PM");
  });

  it("gives the names of months, days, and parts of the day", () => {
    expect(monthNames("id").slice(0, 3)).toEqual(["Januari", "Februari", "Maret"]);
    expect(weekdayNames("id", "short", 7)).toEqual(["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]);
    expect(weekdayNames("de", "long")[0]).toBe("Montag");
    expect([dayPeriodNames("en-US"), dayPeriodNames("ja"), dayPeriodNames("ar")]).toEqual([["AM", "PM"], ["午前", "午後"], ["ص", "م"]]);
    expect(["id", "en-US", "en-GB", "de", "ja", "ar"].map(usesHour12)).toEqual([false, true, false, false, false, true]);
  });
});

describe("reading dates", () => {
  it("what is written can always be read again", () => {
    for (const locale of LOCALES) {
      for (const format of ["numeric", "medium", "long", "full"] satisfies DateFormat[]) {
        for (let day = toEpochDay("2026-01-01"); day <= toEpochDay("2026-12-31"); day += 5) {
          const date = fromEpochDay(day);
          const text = formatDate(date, locale, format);
          if (parseDate(text, locale) !== date) expect.fail(`${locale}: "${text}" became ${parseDate(text, locale)}`);
        }
      }
    }
  });

  it("follows the order of the language", () => {
    expect(parseDate("26/12/2026", "id")).toBe("2026-12-26");
    expect(parseDate("26 des 2026", "id")).toBe("2026-12-26");
    expect(parseDate("12/26/2026", "en-US")).toBe("2026-12-26");
    expect(parseDate("5/4/2026", "id")).toBe("2026-04-05");
    expect(parseDate("5/4/2026", "en-US")).toBe("2026-05-04");
    expect(parseDate("26.12.2026", "de")).toBe("2026-12-26");
    expect(parseDate("2026/12/26", "ja")).toBe("2026-12-26");
    expect(parseDate("٢٦/١٢/٢٠٢٦", "ar")).toBe("2026-12-26");
  });

  it("accepts any separator, none at all, and ISO 8601 everywhere", () => {
    for (const text of ["26-12-2026", "26 12 2026", "26.12.2026", "26122026", " 26 / 12 / 2026 "]) expect(parseDate(text, "id")).toBe("2026-12-26");
    for (const locale of ["id", "en-US", "ja", "ar"]) expect(parseDate("2026-12-26", locale)).toBe("2026-12-26");
    expect(parseDate("１２/２６/２０２６", "en-US")).toBe("2026-12-26");
  });

  it("knows the beginning of a name, capitals, accents, and endings", () => {
    for (const text of ["26 DESEMBER 2026", "26 desem 2026", "Sabtu 26 Des. 2026", "26des2026", "Des 26 2026"]) expect(parseDate(text, "id")).toBe("2026-12-26");
    expect(parseDate("Dec 26th, 2026", "en-US")).toBe("2026-12-26");
    expect(parseDate("1 Marz 2026", "de")).toBe("2026-03-01");
    expect(parseDate("1er janvier 2026", "fr")).toBe("2026-01-01");
    // June and July both begin with these letters, and "ju" is too short for anything.
    expect([parseDate("1 jui 2026", "fr"), parseDate("1 ju 2026", "en-GB")]).toEqual([null, null]);
  });

  it("does not guess", () => {
    for (const text of ["26/12/2026", "2/30/2026", "13/1/2026", "hello", "", "2026", "12/2026", "1/2/3/4", "Dec Nov 2026", "12/26/026", "26 foo 2026"]) {
      expect(parseDate(text, "en-US"), text).toBeNull();
    }
    expect(parseDate("29/2/2025", "id")).toBeNull();
    expect(parseDate("29/2/2024", "id")).toBe("2024-02-29");
  });

  it("a year of two digits is within the hundred years up to the latest one", () => {
    const year = (text: string, latestYear?: number) => parseDate(`1/1/${text}`, "id", { latestYear })?.slice(0, 4);
    expect([year("26"), year("49"), year("50"), year("99")]).toEqual(["2026", "2049", "1950", "1999"]);
    expect([year("26", 2026), year("27", 2026), year("00", 2026)]).toEqual(["2026", "1927", "2000"]);
    expect(parseDate("1/1/46", "id", { today: "2026-12-26" })).toBe("2046-01-01");
    expect(parseDate("1/1/47", "id", { today: "2026-12-26" })).toBe("1947-01-01");
    expect(parseDate("261226", "id")).toBe("2026-12-26");
  });

  it("without a year it is the year of today, when that is known", () => {
    expect(parseDate("26 des", "id", { today: "2026-01-01" })).toBe("2026-12-26");
    expect(parseDate("26/12", "id", { today: "2026-01-01" })).toBe("2026-12-26");
    expect(parseDate("26/12", "id")).toBeNull();
  });

  it("tells whether more typing can still change it", () => {
    const done = (text: string, locale = "id") => readTypedDate(text, locale, { today: "2026-01-01" })?.isComplete;
    expect([done("26/12"), done("26/12/20"), done("26/12/2026"), done("2026-12-2"), done("2026-12-26")]).toEqual([false, false, true, false, true]);
  });
});

describe("reading times", () => {
  it("what is written can always be read again", () => {
    for (const locale of LOCALES) {
      for (const hour12 of [undefined, true, false]) {
        for (let minute = 0; minute < 1440; minute += 13) {
          const time = timeOfMinute(minute);
          const text = formatTime(time, locale, { hour12 });
          if (parseTime(text, locale) !== time) expect.fail(`${locale}: "${text}" became ${parseTime(text, locale)}`);
        }
      }
    }
  });

  it("reads what people type", () => {
    for (const text of ["19:30", "19.30", "7:30 pm", "7:30 P.M.", "730pm", "1930", "19h30", "19:30:15"]) expect(parseTime(text, "en-US"), text).toBe("19:30");
    expect([parseTime("7pm", "en-US"), parseTime("19", "id"), parseTime("7", "en-US"), parseTime("12am", "en-US"), parseTime("12pm", "en-US")])
      .toEqual(["19:00", "19:00", "07:00", "00:00", "12:00"]);
    expect(parseTime("٧:٣٠ م", "ar")).toBe("19:30");
    expect(parseTime("午後7:30", "ja")).toBe("19:30");
    for (const text of ["24:00", "19:60", "13pm", "7:3", "noon", "", "123456"]) expect(parseTime(text, "en-US"), text).toBeNull();
  });
});

describe("digits", () => {
  it("of the language, and of Arabic and Persian keyboards", () => {
    expect(toAsciiDigits("२०२६ ٢٦ ۲۶ 26", "hi-u-nu-deva")).toBe("2026 26 26 26");
    expect([twoDigits(7, "id"), twoDigits(30, "ar-EG")]).toEqual(["07", "٣٠"]);
  });
});
