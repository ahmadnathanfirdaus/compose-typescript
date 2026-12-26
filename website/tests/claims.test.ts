import {
  datesIn, dayOfWeek, daysBetween, formatTime, localDateTimeAt, parseDate, plusDays, plusMonths, toInstant, yearsBetween,
} from "compose-typescript/date";
import { IMAGE_PRESETS } from "compose-typescript/image";
import { createHttpClient, type HttpError } from "compose-typescript/network";
import { expect, test } from "vitest";
import * as main from "compose-typescript";
import { Typography } from "compose-typescript/ui";

/** What the texts say about results. When one of these fails, a page is wrong. */
test("docs/dates: the results next to the code", () => {
  expect(plusDays("2026-12-26", 7)).toBe("2027-01-02");
  expect(plusMonths("2026-01-31", 1)).toBe("2026-02-28");
  expect(daysBetween("2026-12-26", "2027-01-01")).toBe(6);
  expect(yearsBetween("2000-02-29", "2026-02-28")).toBe(25);
  expect(dayOfWeek("2026-12-26")).toBe(6);
  expect(datesIn({ start: "2026-12-30", end: "2027-01-01" })).toHaveLength(3);
  expect(formatTime("19:30", "en").replace(/\s/g, " ")).toBe("7:30 PM");
  expect(parseDate("26/12/2026", "id")).toBe("2026-12-26");
  expect(parseDate("12/26/2026", "en-US")).toBe("2026-12-26");
  const start = toInstant("2026-12-26T19:30", "Asia/Jakarta");
  expect(start).toBeInstanceOf(Date);
  expect(localDateTimeAt(start, "Europe/Berlin")).toBe("2026-12-26T13:30");
});

test("docs/networking: only a GET is repeated, two more times", async () => {
  const calls: string[] = [];
  const http = createHttpClient({
    baseUrl: "/api", retryDelayMillis: 1,
    fetch: async (_url, init) => { calls.push(init.method!); return new Response("{}", { status: 503 }); },
  });
  await expect(http.get("/a")).rejects.toMatchObject({ kind: "status", status: 503 } satisfies Partial<HttpError>);
  await expect(http.post("/a", {})).rejects.toMatchObject({ kind: "status" });
  expect(calls).toEqual(["GET", "GET", "GET", "POST"]);
});

test("docs/files: the presets exist by the names that are used", () => {
  expect(Object.keys(IMAGE_PRESETS)).toEqual(["original", "high", "medium", "small"]);
});

test("components/text: thirteen styles", () => {
  expect(Object.keys(Typography)).toHaveLength(13);
  expect(Object.keys(Typography)[0]).toBe("displayLarge");
  expect(Object.keys(Typography).at(-1)).toBe("labelSmall");
});

test("docs/compose: what is missing is really missing", () => {
  for (const name of ["LazyHorizontalGrid", "FlowRow", "FlowColumn", "ConstraintLayout", "Brush", "TextFieldState", "BackHandler", "NavHost", "AnnotatedString", "drawWithContent", "drawWithCache"]) {
    expect(Object.keys(main), name).not.toContain(name);
  }
  expect("layout" in main.Modifier).toBe(false);
});

test("docs/styling: every method in the table exists", async () => {
  const { articleOf } = await import("../src/content/library.ts");
  const table = articleOf("/docs/styling")!.blocks.find((block) => block.kind === "table")!;
  const names = table.rows.flatMap((row) => row[1]).flatMap((part) => (typeof part === "object" ? [part.text] : []));
  expect(names.length).toBeGreaterThan(30);
  for (const name of names) expect(typeof (main.Modifier as unknown as Record<string, unknown>)[name], name).toBe("function");
});
