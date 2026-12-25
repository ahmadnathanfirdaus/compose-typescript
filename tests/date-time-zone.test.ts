import { describe, expect, it } from "vitest";
import {
  localDateTimeAt, plusMinutes, possibleInstants, timeZoneLabel, todayIn, toInstant, toIsoWithOffset, type LocalDateTime,
} from "../src/date/index.ts";

const iso = (dateTime: LocalDateTime, zone: string, choice?: "compatible" | "earlier" | "later") => toInstant(dateTime, zone, choice).toISOString().slice(0, 16);

describe("a moment and what clocks show", () => {
  it("in time zones without daylight saving", () => {
    expect(localDateTimeAt("2026-12-26T12:30:00Z", "Asia/Jakarta")).toBe("2026-12-26T19:30");
    expect(iso("2026-12-26T19:30", "Asia/Jakarta")).toBe("2026-12-26T12:30");
    expect(localDateTimeAt("2026-12-26T18:00:00+01:00", "Asia/Tokyo")).toBe("2026-12-27T02:00");
    expect(localDateTimeAt(new Date(Date.UTC(2026, 11, 26, 17)), "Asia/Jakarta")).toBe("2026-12-27T00:00");
  });

  it("with half hours and quarters", () => {
    expect(localDateTimeAt("2026-12-26T00:00:00Z", "Asia/Kolkata")).toBe("2026-12-26T05:30");
    expect(localDateTimeAt("2026-12-26T00:00:00Z", "Asia/Kathmandu")).toBe("2026-12-26T05:45");
    expect(localDateTimeAt("2026-07-01T00:00:00Z", "America/St_Johns")).toBe("2026-06-30T21:30");
    expect(iso("2026-12-26T05:45", "Asia/Kathmandu")).toBe("2026-12-26T00:00");
    // The clock there moves by half an hour.
    expect(possibleInstants("2026-10-04T02:15", "Australia/Lord_Howe").kind).toBe("skipped");
    expect(localDateTimeAt(toInstant("2026-10-04T02:15", "Australia/Lord_Howe"), "Australia/Lord_Howe")).toBe("2026-10-04T02:45");
  });

  it("today depends on where you are", () => {
    const now = "2026-12-26T18:00:00Z";
    expect([todayIn("Asia/Jakarta", now), todayIn("Europe/Berlin", now), todayIn("Pacific/Kiritimati", now), todayIn("Pacific/Pago_Pago", now)])
      .toEqual(["2026-12-27", "2026-12-26", "2026-12-27", "2026-12-26"]);
  });

  it("text without a time zone is refused instead of guessed", () => {
    expect(() => localDateTimeAt("2026-12-26T12:30:00", "Asia/Jakarta")).toThrow("does not say which time zone it is in");
    expect(() => localDateTimeAt("2026-12-26", "Asia/Jakarta")).toThrow("does not say which time zone it is in");
    expect(() => localDateTimeAt("noon tomorrowZ", "Asia/Jakarta")).toThrow("is not a moment");
  });
});

describe("when the clock is changed", () => {
  it("in spring a time is skipped, and moves forward by default", () => {
    // Berlin went from 02:00 to 03:00 on 29 March 2026.
    expect(possibleInstants("2026-03-29T02:30", "Europe/Berlin").kind).toBe("skipped");
    expect(iso("2026-03-29T02:30", "Europe/Berlin")).toBe("2026-03-29T01:30");
    expect(localDateTimeAt(toInstant("2026-03-29T02:30", "Europe/Berlin"), "Europe/Berlin")).toBe("2026-03-29T03:30");
    expect(localDateTimeAt(toInstant("2026-03-29T02:30", "Europe/Berlin", "earlier"), "Europe/Berlin")).toBe("2026-03-29T01:30");
    expect(iso("2026-03-29T01:59", "Europe/Berlin")).toBe("2026-03-29T00:59");
    expect(iso("2026-03-29T03:00", "Europe/Berlin")).toBe("2026-03-29T01:00");
    expect(localDateTimeAt(toInstant("2026-03-08T02:30", "America/New_York"), "America/New_York")).toBe("2026-03-08T03:30");
  });

  it("in autumn a time comes twice, and the first one counts by default", () => {
    const { kind, earlier, later } = possibleInstants("2026-10-25T02:30", "Europe/Berlin");
    expect([kind, earlier.toISOString(), later.toISOString()]).toEqual(["repeated", "2026-10-25T00:30:00.000Z", "2026-10-25T01:30:00.000Z"]);
    expect(iso("2026-10-25T02:30", "Europe/Berlin")).toBe("2026-10-25T00:30");
    expect(iso("2026-10-25T02:30", "Europe/Berlin", "later")).toBe("2026-10-25T01:30");
    expect(possibleInstants("2026-10-25T01:59", "Europe/Berlin").kind).toBe("unique");
    expect(possibleInstants("2026-10-25T03:00", "Europe/Berlin").kind).toBe("unique");
  });

  it("a whole day can be missing", () => {
    // Samoa moved to the other side of the date line and had no 30 December 2011.
    expect(possibleInstants("2011-12-30T12:00", "Pacific/Apia").kind).toBe("skipped");
    expect(localDateTimeAt(toInstant("2011-12-30T12:00", "Pacific/Apia"), "Pacific/Apia")).toBe("2011-12-31T12:00");
  });

  it("agrees with Date about every half hour around the changes of a year", () => {
    const zones = ["Asia/Jakarta", "Europe/Berlin", "America/New_York", "Australia/Lord_Howe", "America/St_Johns", "Asia/Kolkata", "Africa/Casablanca", "Asia/Tehran", "America/Sao_Paulo"];
    for (const zone of zones) {
      let kinds = 0;
      for (let at = Date.UTC(2026, 0, 1); at < Date.UTC(2027, 0, 1); at += 6.5 * 3_600_000) {
        const shown = localDateTimeAt(at, zone);
        const { kind, earlier, later } = possibleInstants(shown, zone);
        if (earlier.getTime() !== at && later.getTime() !== at) expect.fail(`${zone} ${new Date(at).toISOString()} shows ${shown}`);
        if (kind === "skipped") expect.fail(`${zone} showed ${shown}, which should not exist`);
        kinds++;
      }
      expect(kinds).toBeGreaterThan(1300);
    }
  });

  it("works from 1900 to 2100, also where the offset had seconds", () => {
    for (const year of [1900, 1925, 1945, 1970, 2000, 2050, 2100]) {
      for (const zone of ["Asia/Jakarta", "Europe/Amsterdam", "America/New_York", "Asia/Kolkata"]) {
        for (const day of ["01-01", "07-01"]) {
          const shown = `${year}-${day}T12:34` as LocalDateTime;
          expect(localDateTimeAt(toInstant(shown, zone), zone)).toBe(shown);
        }
      }
    }
  });

  it("adding minutes moves the hands, not the time that passes", () => {
    expect(plusMinutes("2026-03-29T01:30", 60)).toBe("2026-03-29T02:30");
  });
});

describe("text", () => {
  it("writes the offset of that moment", () => {
    expect(toIsoWithOffset("2026-12-26T19:30", "Asia/Jakarta")).toBe("2026-12-26T19:30:00+07:00");
    expect(toIsoWithOffset("2026-07-01T12:00", "America/St_Johns")).toBe("2026-07-01T12:00:00-02:30");
    expect(toIsoWithOffset("2026-10-25T02:30", "Europe/Berlin", "later")).toBe("2026-10-25T02:30:00+01:00");
    expect(toIsoWithOffset("2026-03-29T02:30", "Europe/Berlin")).toBe("2026-03-29T03:30:00+02:00");
    expect(toIsoWithOffset("2026-12-26T19:30", "UTC")).toBe("2026-12-26T19:30:00+00:00");
    for (const text of [toIsoWithOffset("1900-01-01T12:00", "Europe/Amsterdam")]) expect(Number.isNaN(Date.parse(text))).toBe(false);
  });

  it("names the time zone, with summer and winter time", () => {
    expect(timeZoneLabel("Asia/Jakarta", "id", "2026-12-26T00:00:00Z")).toBe("WIB (Asia/Jakarta)");
    expect(timeZoneLabel("America/New_York", "en-US", "2026-12-26T00:00:00Z")).toBe("EST (America/New York)");
    expect(timeZoneLabel("America/New_York", "en-US", "2026-07-01T00:00:00Z")).toBe("EDT (America/New York)");
    expect(timeZoneLabel("UTC", "en", 0)).toBe("UTC");
  });
});
