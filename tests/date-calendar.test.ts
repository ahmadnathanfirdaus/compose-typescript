import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CompositionLocalProvider, flushSync, mutableStateOf, renderComposable, renderToString, type Composition, type Content,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import { monthAround, rememberDatePickerState, weekAround, LocalDateLabels, type DatePickerState, type DateRange, type LocalDate } from "../src/date/index.ts";
import {
  DatePicker, DatePickerDialog, DateRangePicker, MultipleDatePicker, type DatePickerProps,
} from "../src/ui/date/index.ts";
import { DateRangeCalendar } from "../src/material/date/index.ts";
import { LABELS } from "./date-labels.ts";
import { LocalLocale } from "../src/i18n/locale.ts";
import { lookOf, moveByKey, moveInRows, weeksOf } from "../src/date/calendar/calendar-math.ts";

let box: HTMLElement;
let app: Composition | undefined;
beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-26T05:00:00Z") });
  document.body.innerHTML = "";
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  document.documentElement.removeAttribute("dir");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const inApp = (content: Content, locale = "en-US") => () =>
  CompositionLocalProvider([LocalDateLabels.provides(LABELS), LocalLocale.provides(locale)], content);
const show = (content: Content, locale?: string) => (app = renderComposable(box, inApp(content, locale)));
const $ = <E extends HTMLElement = HTMLElement>(sel: string) => box.querySelector<E>(sel)!;
const day = (date: string) => $(`td[data-date="${date}"]`);
const named = (name: string) => [...box.querySelectorAll<HTMLElement>("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent)!.startsWith(name))!;
const click = (el: Element) => { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); flushSync(); };
const press = (key: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  document.activeElement!.dispatchEvent(e);
  flushSync();
  return e;
};
const focusedDate = () => (document.activeElement as HTMLElement).dataset.date;
const title = () => $("[aria-expanded]").textContent;

describe("the days of a month", () => {
  it("always fills six weeks", () => {
    for (const month of ["2026-02-01", "2024-02-01", "2026-08-01", "2026-12-01"] as LocalDate[]) {
      const weeks = weeksOf(month, 1);
      expect([weeks.length, ...new Set(weeks.map((w) => w.length))]).toEqual([6, 7]);
      expect(weeks.flat().filter((d) => !d.isOutside)[0].date).toBe(month);
    }
    // February 2027 begins on a Monday and has exactly four weeks.
    expect(weeksOf("2027-02-01", 1).flat().filter((d) => !d.isOutside)).toHaveLength(28);
  });

  it("moves with every key of the grid", () => {
    const from = (key: string, init = {}, rtl = false) => moveByKey("2026-12-26", { key, ...init }, { firstDay: 1, rtl });
    expect([from("ArrowRight"), from("ArrowLeft"), from("ArrowDown"), from("ArrowUp")]).toEqual(["2026-12-27", "2026-12-25", "2027-01-02", "2026-12-19"]);
    expect([from("Home"), from("End")]).toEqual(["2026-12-21", "2026-12-27"]);
    expect([from("PageUp"), from("PageDown"), from("PageUp", { shiftKey: true }), from("PageDown", { shiftKey: true })])
      .toEqual(["2026-11-26", "2027-01-26", "2025-12-26", "2027-12-26"]);
    expect([from("ArrowRight", {}, true), from("ArrowLeft", {}, true)]).toEqual(["2026-12-25", "2026-12-27"]);
    expect([from("a"), from("ArrowLeft", { altKey: true }), from("Home", { ctrlKey: true })]).toEqual([null, null, null]);
    expect(moveByKey("2026-01-31", { key: "PageDown" }, { firstDay: 1, rtl: false })).toBe("2026-02-28");
  });

  it("moves through years in rows", () => {
    const options = { count: 10, columns: 4, rtl: false };
    expect([moveInRows(5, "ArrowDown", options), moveInRows(8, "ArrowDown", options), moveInRows(1, "ArrowUp", options)]).toEqual([9, 8, 1]);
    expect([moveInRows(5, "Home", options), moveInRows(5, "End", options), moveInRows(5, "PageDown", options), moveInRows(5, "x", options)]).toEqual([0, 9, 9, null]);
    expect(moveInRows(5, "ArrowRight", { ...options, rtl: true })).toBe(4);
  });

  it("shows the range up to the pointer before it is finished", () => {
    const marks = { selected: ["2026-12-24"] as LocalDate[], range: { start: "2026-12-24", end: null } as DateRange };
    const looks = (pointed: LocalDate | null) => (["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"] as LocalDate[]).map((d) => lookOf(d, marks, pointed));
    expect(looks("2026-12-26")).toEqual(["selected start preview", "between preview", "end preview", ""]);
    expect(looks("2026-12-20")).toEqual(["selected", "", "", ""]);
    expect(looks(null)).toEqual(["selected", "", "", ""]);
  });
});

describe("DatePicker", () => {
  const value = mutableStateOf<LocalDate | null>(null);
  beforeEach(() => { value.value = null; });
  const picker = (props: Partial<DatePickerProps> = {}, locale?: string) =>
    show(() => DatePicker({ label: "Event date", value: value.value, onValueChange: (d) => (value.value = d), ...props }), locale);

  it("exported HTML does not know the date, and has the same size", () => {
    const { html } = renderToString(inApp(() => DatePicker({ label: "Event date" })));
    expect(html).not.toMatch(/20\d\d/);
    expect(html).not.toContain("aria-current");
    expect(html.match(/<tr/g)).toHaveLength(7);
    expect(html.match(/<td/g)).toHaveLength(42);
    // With a date it is complete, apart from the mark for today.
    const { html: chosen } = renderToString(inApp(() => DatePicker({ label: "Event date", value: "2026-12-26" })));
    expect(chosen).toContain("December 2026");
    expect(chosen).not.toContain("aria-current");
  });

  it("takes over the exported HTML without replacing a single cell", () => {
    const content = () => DatePicker({ label: "Event date", value: "2026-12-10" as LocalDate });
    box.innerHTML = renderToString(inApp(content)).html;
    const before = [...box.querySelectorAll("*")];
    show(content);
    expect([...box.querySelectorAll("*")].every((el, i) => el === before[i])).toBe(true);
    expect(day("2026-12-26").getAttribute("aria-current")).toBe("date");
  });

  it("shows this month, marks today, and names every day in full", () => {
    picker();
    expect(title()).toBe("December 2026");
    expect(day("2026-12-26").getAttribute("aria-current")).toBe("date");
    expect(day("2026-12-24").getAttribute("aria-label")).toBe("Thursday, December 24, 2026");
    expect($("table").getAttribute("role")).toBe("grid");
    expect($("table").getAttribute("aria-label")).toBe("December 2026");
    expect([...box.querySelectorAll("th")].map((th) => th.getAttribute("aria-label"))[0]).toBe("Sunday");
    // Cells outside the month are empty.
    expect([...box.querySelectorAll("tbody td")][0].textContent).toBe("");
    expect(box.querySelectorAll("td[tabindex='0']")).toHaveLength(1);
  });

  it("moves the mark after midnight", () => {
    picker({ timeZone: "UTC" });
    vi.advanceTimersByTime(19 * 3_600_000 + 1000);
    flushSync();
    expect($("[aria-current=date]").dataset.date).toBe("2026-12-27");
  });

  it("chooses with a click and with Enter, and leaves refused days alone", () => {
    picker({ min: "2026-12-05", isSelectable: (d) => d !== "2026-12-25" });
    click(day("2026-12-24").firstElementChild!);
    expect(value.value).toBe("2026-12-24");
    expect(day("2026-12-24").getAttribute("aria-selected")).toBe("true");
    for (const date of ["2026-12-25", "2026-12-04"]) {
      expect(day(date).getAttribute("aria-disabled")).toBe("true");
      click(day(date));
    }
    expect(value.value).toBe("2026-12-24");
    day("2026-12-24").focus();
    press("ArrowRight");
    press("ArrowRight");
    expect(press("Enter").defaultPrevented).toBe(true);
    expect(value.value).toBe("2026-12-26");
  });

  it("the keyboard goes on into other months, and stops at the limits", () => {
    picker({ min: "2026-11-10", max: "2027-01-05" });
    day("2026-12-26").focus();
    press("PageDown");
    expect([focusedDate(), title()]).toEqual(["2027-01-05", "January 2027"]);
    // The day is read with its month, so nothing else says it.
    expect($("[role=status]").textContent).toBe("");
    press("ArrowDown");
    expect(focusedDate()).toBe("2027-01-05");
    press("PageUp", { shiftKey: true });
    expect(focusedDate()).toBe("2026-11-10");
    expect(box.querySelectorAll("td[tabindex='0']")).toHaveLength(1);
  });

  it("is mirrored in languages written from right to left", () => {
    document.documentElement.setAttribute("dir", "rtl");
    vi.spyOn(globalThis, "getComputedStyle").mockReturnValue({ direction: "rtl" } as CSSStyleDeclaration);
    picker({}, "ar");
    expect(title()).toBe("ديسمبر 2026");
    expect($("th").getAttribute("aria-label")).toBe("السبت");
    day("2026-12-26").focus();
    press("ArrowLeft");
    expect(focusedDate()).toBe("2026-12-27");
  });

  it("the arrows stop at the first and last month without losing the focus", () => {
    picker({ min: "2026-12-05", max: "2027-01-31" });
    const [previous, next] = [named("Previous month"), named("Next month")];
    expect(previous.getAttribute("aria-disabled")).toBe("true");
    click(previous);
    expect(title()).toBe("December 2026");
    next.focus();
    click(next);
    expect([title(), document.activeElement === next, next.getAttribute("aria-disabled")]).toEqual(["January 2027", true, "true"]);
  });

  it("reaches a birthday by year, month, and day", () => {
    picker({ min: "1900-01-01", max: "2026-12-26", initialView: "years" });
    const year = $("[role=option][data-value='1990']");
    expect(box.querySelectorAll("[role=option]")).toHaveLength(127);
    expect((box.querySelector("[role=option][tabindex='0']") as HTMLElement).dataset.value).toBe("2026");
    click(year);
    expect((document.activeElement as HTMLElement).textContent).toBe("Jan");
    press("ArrowRight");
    press("ArrowDown");
    click(document.activeElement!);
    expect([title(), focusedDate()]).toEqual(["May 1990", "1990-05-01"]);
    click(day("1990-05-17"));
    expect(value.value).toBe("1990-05-17");
  });

  it("does not offer months outside the limits", () => {
    picker({ max: "2026-03-15" });
    click($("[aria-expanded]"));
    click($("[data-value='2026']"));
    expect([...box.querySelectorAll("[role=option]")].map((o) => o.getAttribute("aria-disabled"))).toEqual([null, null, null, ...Array(9).fill("true")]);
  });

  it("follows a date that the app changes, but not a click", () => {
    picker({ showOutsideDates: true });
    value.value = "2027-03-10";
    flushSync();
    expect(title()).toBe("March 2027");
    // A day of the next month is a way to get there.
    click(day("2027-04-01"));
    expect([value.value, title(), focusedDate()]).toEqual(["2027-04-01", "April 2027", "2027-04-01"]);
  });

  it("starts the week where the language does, or where the app says", () => {
    const first = () => $("th").getAttribute("aria-label");
    picker({}, "de");
    expect(first()).toBe("Montag");
    app!.dispose();
    picker({ firstDay: 7 }, "de");
    expect(first()).toBe("Sonntag");
  });

  it("shows week numbers", () => {
    picker({ showWeekNumbers: true, firstDay: 1 });
    const numbers = [...box.querySelectorAll("th[scope=row]")];
    expect(numbers.map((th) => th.textContent)).toEqual(["49", "50", "51", "52", "53"]);
    expect(numbers[0].getAttribute("aria-label")).toBe("Week 49");
  });

  it("shows something of the app on a day, and reads it", () => {
    picker({ dayContent: (d) => { if (d === "2026-12-24") Text("•"); }, dayDescription: (d) => (d === "2026-12-24" ? "2 events" : undefined) });
    expect(day("2026-12-24").getAttribute("aria-label")).toBe("Thursday, December 24, 2026, 2 events");
    expect(day("2026-12-24").querySelector("[data-k-day-extra]")!.textContent).toBe("•");
  });

  it("works without state from the app, and sends its date with a form", () => {
    show(() => DatePicker({ label: "Event date", name: "date" }));
    click(day("2026-12-24"));
    expect($<HTMLInputElement>("input[type=hidden][name=date]").value).toBe("2026-12-24");
  });

  it("keeps its state object, and goes to a date set from code", () => {
    let state!: DatePickerState;
    show(() => {
      state = rememberDatePickerState({ initialMonth: "2026-05-20" });
      DatePicker({ label: "Event date", state });
    });
    expect([title(), state.displayedMonth]).toEqual(["May 2026", "2026-05-01"]);
    click(day("2026-05-09"));
    expect(state.selectedDate).toBe("2026-05-09");
    state.selectedDate = "2027-02-03";
    flushSync();
    expect(title()).toBe("February 2027");
  });

  it("only draws the days again that look different", () => {
    const drawn: string[] = [];
    picker({ dayContent: (d) => { drawn.push(d); } });
    drawn.length = 0;
    const cell = day("2026-12-10");
    click(day("2026-12-24"));
    // The one that is chosen now, and today, which was the Tab stop until now.
    expect(drawn).toEqual(["2026-12-24", "2026-12-26"]);
    expect(day("2026-12-10")).toBe(cell);
  });

  it("says which labels are missing", () => {
    expect(() => renderComposable(box, () => DatePicker({ label: "x" }))).toThrow("DatePicker needs the labels previousMonth, nextMonth");
  });
});

describe("MultipleDatePicker", () => {
  it("adds and takes away dates, up to a number of them", () => {
    const values = mutableStateOf<LocalDate[]>([]);
    show(() => MultipleDatePicker({ label: "Days off", values: values.value, onValuesChange: (v) => (values.value = v), maxCount: 2, name: "day" }));
    click(day("2026-12-24"));
    click(day("2026-12-10"));
    expect(values.value).toEqual(["2026-12-10", "2026-12-24"]);
    expect($("table").getAttribute("aria-multiselectable")).toBe("true");
    click(day("2026-12-11"));
    expect(values.value).toHaveLength(2);
    expect([...box.querySelectorAll<HTMLInputElement>("input[name=day]")].map((i) => i.value)).toEqual(["2026-12-10", "2026-12-24"]);
    click(day("2026-12-10"));
    expect(values.value).toEqual(["2026-12-24"]);
  });
});

describe("DateRangePicker", () => {
  const range = mutableStateOf<DateRange>({ start: null, end: null });
  beforeEach(() => { range.value = { start: null, end: null }; });

  it("takes two clicks, shows the days in between, and reads the ends", () => {
    show(() => DateRangePicker({ label: "Stay", value: range.value, onValueChange: (r) => (range.value = r), startName: "from", endName: "to" }));
    click(day("2026-12-21"));
    day("2026-12-23").dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    flushSync();
    expect(day("2026-12-22").dataset.kLook).toBe("between preview");
    click(day("2026-12-23"));
    expect(range.value).toEqual({ start: "2026-12-21", end: "2026-12-23" });
    expect([day("2026-12-21"), day("2026-12-22"), day("2026-12-23")].map((d) => d.dataset.kLook)).toEqual(["selected start", "between", "selected end"]);
    expect(day("2026-12-21").getAttribute("aria-label")).toBe("Monday, December 21, 2026, first day");
    expect(day("2026-12-23").getAttribute("aria-label")).toBe("Wednesday, December 23, 2026, last day");
    expect([$<HTMLInputElement>("[name=from]").value, $<HTMLInputElement>("[name=to]").value]).toEqual(["2026-12-21", "2026-12-23"]);
  });

  it("shows two months on wide screens, and stays there while choosing in the second one", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    show(() => DateRangePicker({ label: "Stay", value: range.value, onValueChange: (r) => (range.value = r), months: 2 }));
    expect(title()).toBe("December 2026 – January 2027");
    expect(box.querySelectorAll("table")).toHaveLength(2);
    click(day("2027-01-05"));
    click(day("2027-01-08"));
    expect([range.value.end, title()]).toEqual(["2027-01-08", "December 2026 – January 2027"]);
    day("2026-12-31").focus();
    press("ArrowRight");
    expect([focusedDate(), title()]).toEqual(["2027-01-01", "December 2026 – January 2027"]);
    press("PageDown");
    expect([focusedDate(), title()]).toEqual(["2027-02-01", "January – February 2027"]);
  });

  it("names one month where there is room for one, and its arrow leads on to the last month", () => {
    show(() => DateRangeCalendar({ contentDescription: "Stay", value: range.value, onValueChange: (r) => (range.value = r), min: "2027-01-01", max: "2027-02-20" }));
    // Both headers are in the HTML: the second one is the one that CSS shows below 768px.
    const narrow = [...box.querySelectorAll<HTMLElement>("[aria-expanded]")][1];
    expect(narrow.textContent).toBe("January 2027");
    const [next] = [...box.querySelectorAll<HTMLElement>("button")].filter((b) => b.getAttribute("aria-label") === "Next month").slice(1);
    expect(next.getAttribute("aria-disabled")).toBeNull();
    click(next);
    expect([...box.querySelectorAll<HTMLElement>("[aria-expanded]")][1].textContent).toBe("February 2027");
    // The last month that max allows, and no further.
    expect([...box.querySelectorAll<HTMLElement>("button")].filter((b) => b.getAttribute("aria-label") === "Next month")[1].getAttribute("aria-disabled")).toBe("true");
  });

  it("is exported with both headers, so a phone and a wide screen are right without JavaScript", () => {
    const { html, css } = renderToString(inApp(() => DateRangeCalendar({
      contentDescription: "Stay", value: { start: null, end: null }, min: "2027-01-01", max: "2027-02-20", today: "2027-01-10",
    })));
    expect(html).toContain("January 2027");
    expect(html).toContain("January – February 2027");
    expect(css).toMatch(/min-width:48rem/);
  });

  it("has presets that follow today and the limits", () => {
    show(() => DateRangePicker({
      label: "Stay", value: range.value, onValueChange: (r) => (range.value = r), min: "2026-12-10",
      presets: [
        { label: "This week", rangeOf: (today) => weekAround(today, 1) },
        { label: "This month", rangeOf: monthAround },
        { label: "Last year", rangeOf: () => ({ start: "2025-01-01", end: "2025-12-31" }) },
      ],
    }));
    click(named("This month"));
    expect(range.value).toEqual({ start: "2026-12-10", end: "2026-12-31" });
    expect(named("This month").getAttribute("aria-pressed")).toBe("true");
    click(named("This week"));
    expect(range.value).toEqual({ start: "2026-12-21", end: "2026-12-27" });
    expect(named("Last year").hasAttribute("disabled")).toBe(true);
  });

  it("does not go over a day that is taken when that is asked for", () => {
    show(() => DateRangePicker({
      label: "Stay", value: range.value, onValueChange: (r) => (range.value = r), allowGaps: false, isSelectable: (d) => d !== "2026-12-22",
    }));
    click(day("2026-12-21"));
    click(day("2026-12-24"));
    expect(range.value).toEqual({ start: "2026-12-24", end: null });
  });
});

describe("DatePickerDialog", () => {
  it("only gives the date once it is confirmed", () => {
    const onConfirm = vi.fn();
    const open = mutableStateOf(true);
    show(() => DatePickerDialog({ open: open.value, onDismissRequest: () => (open.value = false), label: "Birthday", value: "2026-12-10", onConfirm }));
    expect((document.activeElement as HTMLElement).dataset.date).toBe("2026-12-10");
    click(day("2026-12-24"));
    expect(box.querySelector("[aria-live=polite]")!.textContent).toBe("Thu, Dec 24, 2026");
    expect(onConfirm).not.toHaveBeenCalled();
    click(named("OK"));
    expect(onConfirm).toHaveBeenCalledWith("2026-12-24");
    click(named("Cancel"));
    expect(open.value).toBe(false);
  });
});
