import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CompositionLocalProvider, flushSync, mutableStateOf, renderComposable, renderToString, type Composition, type Content,
} from "../src/framework.ts";
import { Dialog } from "../src/ui/index.ts";
import {
  rememberDatePickerState, rememberDateRangePickerState, rememberTimePickerState, type LocalDate, type LocalDateTime, type LocalTime,
} from "../src/date/index.ts";
import {
  DatePickerField, DateTimePickerField, LocalDateLabels, TimePicker, TimePickerField, type DatePickerFieldProps,
  type DateTimePickerFieldProps, type TimePickerFieldProps, type TimePickerProps,
} from "../src/ui/date/index.ts";
import { dialAngle, dialPlace, dialValueAt, roundMinute, stepMinute, typePart } from "../src/ui/date/time/time-math.ts";
import { LocalLocale } from "../src/i18n/locale.ts";
import { LocalSaveableStateRegistry, SaveableStateRegistry, type SavedValues } from "../src/saveable/registry.ts";
import { LABELS } from "./date-labels.ts";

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
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const inApp = (content: Content, locale = "id") => () =>
  CompositionLocalProvider([LocalDateLabels.provides(LABELS), LocalLocale.provides(locale)], content);
const show = (content: Content, locale?: string) => (app = renderComposable(box, inApp(content, locale)));
const $ = <E extends HTMLElement = HTMLInputElement>(sel: string) => box.querySelector<E>(sel)!;
const named = (name: string) => [...box.querySelectorAll<HTMLElement>("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent)!.startsWith(name))!;
const click = (el: Element) => { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); flushSync(); };
const write = (el: HTMLInputElement, text: string) => {
  el.value = text;
  el.setSelectionRange(text.length, text.length);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};
const leave = (el: HTMLElement) => { el.dispatchEvent(new FocusEvent("blur")); flushSync(); };
const press = (el: Element, key: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e);
  flushSync();
  return e;
};

describe("DatePickerField", () => {
  const value = mutableStateOf<LocalDate | null>(null);
  let changes: (LocalDate | null)[] = [];
  beforeEach(() => { value.value = null; changes = []; });
  const field = (props: Partial<DatePickerFieldProps> = {}, locale?: string) => {
    show(() => DatePickerField({ label: "Birthday", value: value.value, onValueChange: (d) => { changes.push(d); value.value = d; }, ...props }), locale);
    return $("input:not([type=hidden])");
  };

  it("is the browser's own field until there is JavaScript", () => {
    const { html } = renderToString(inApp(() => DatePickerField({ label: "Birthday", name: "birthday", value: "2026-12-26", min: "1900-01-01", required: true })));
    expect(html).toMatch(/<input[^>]*type="date"/);
    expect(html).toMatch(/<input[^>]*name="birthday"/);
    expect(html).toMatch(/<input[^>]*value="2026-12-26"/);
    expect(html).toMatch(/<input[^>]*min="1900-01-01"/);
    expect(html).not.toContain("hidden\"");
    expect(html.match(/<input/g)).toHaveLength(1);
  });

  it("becomes a text field that sends the ISO date, on the same element", () => {
    box.innerHTML = renderToString(inApp(() => DatePickerField({ label: "Birthday", name: "birthday", value: "2026-12-26" }))).html;
    const before = $("input");
    const input = field({ name: "birthday", value: "2026-12-26" });
    expect(input).toBe(before);
    expect([input.type, input.value, input.name]).toEqual(["text", "26/12/2026", ""]);
    expect($("input[type=hidden]").value).toBe("2026-12-26");
    expect($("input[type=hidden]").name).toBe("birthday");
  });

  it("reads what is typed, and writes it the usual way once the field is left", () => {
    const input = field();
    write(input, "26 des 26");
    expect(changes).toEqual([]);
    leave(input);
    expect([changes, input.value]).toEqual([["2026-12-26"], "26/12/2026"]);
    // With all four digits of the year there is nothing left to wait for.
    write(input, "1/2/2027");
    expect([value.value, input.value]).toEqual(["2027-02-01", "1/2/2027"]);
    leave(input);
    expect([changes, input.value]).toEqual([["2026-12-26", "2027-02-01"], "01/02/2027"]);
  });

  it("follows the order of the language", () => {
    const input = field({}, "en-US");
    write(input, "12/26/2026");
    expect(value.value).toBe("2026-12-26");
  });

  it("says what is wrong, only after the field is left, and keeps the text", () => {
    const problems: unknown[] = [];
    const input = field({ min: "2026-01-01", max: "2026-12-31", isSelectable: (d) => d !== "2026-12-25", onProblemChange: (p) => problems.push(p) });
    const message = () => document.getElementById(input.getAttribute("aria-describedby") ?? "")?.textContent;
    write(input, "31/2/2026");
    expect(input.getAttribute("aria-invalid")).toBeNull();
    leave(input);
    expect([input.value, input.getAttribute("aria-invalid"), message()]).toEqual(["31/2/2026", "true", "unparsable"]);
    write(input, "1/12/2025");
    leave(input);
    expect(message()).toBe("too-early 1 Januari 2026");
    write(input, "1/1/2027");
    leave(input);
    expect(message()).toBe("too-late 31 Desember 2026");
    write(input, "25/12/2026");
    leave(input);
    expect(message()).toBe("unavailable");
    write(input, "24/12/2026");
    expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(value.value).toBe("2026-12-24");
    expect(problems).toEqual(["unparsable", "too-early", "too-late", "unavailable", null]);
  });

  it("text that is refused takes the old date away", () => {
    value.value = "2026-12-26";
    const input = field();
    write(input, "nonsense");
    expect(value.value).toBe("2026-12-26");
    leave(input);
    expect([value.value, input.value]).toEqual([null, "nonsense"]);
    value.value = "2026-05-01";
    flushSync();
    expect([input.value, input.getAttribute("aria-invalid")]).toEqual(["01/05/2026", null]);
    write(input, "");
    leave(input);
    expect([value.value, input.getAttribute("aria-invalid")]).toEqual([null, null]);
  });

  it("the message of the app goes first", () => {
    const input = field({ error: "Fill in your birthday", supportingText: "As in your passport" });
    expect(document.getElementById(input.getAttribute("aria-describedby")!)!.textContent).toBe("Fill in your birthday");
  });

  it("Enter hands over the date before the form is sent", () => {
    const input = field();
    write(input, "26 des");
    expect(press(input, "Enter").defaultPrevented).toBe(false);
    expect(value.value).toBe("2026-12-26");
  });

  it("two digits are a year in the past when only the past is allowed", () => {
    const input = field({ max: "2026-12-26" });
    write(input, "17/5/30");
    leave(input);
    expect(value.value).toBe("1930-05-17");
  });

  it("opens a calendar next to it, and gives the focus back after a choice", () => {
    value.value = "2026-05-17";
    const input = field();
    const button = named("Open calendar");
    expect(button.getAttribute("aria-label")).toBe("Open calendar, 17 Mei 2026");
    click(button);
    const popup = $<HTMLElement>("[popover]");
    expect([popup.getAttribute("role"), popup.getAttribute("aria-label"), button.getAttribute("aria-expanded")]).toEqual(["dialog", "Birthday", "true"]);
    expect((document.activeElement as HTMLElement).dataset.date).toBe("2026-05-17");
    click($("td[data-date='2026-05-20']"));
    expect([value.value, input.value]).toEqual(["2026-05-20", "20/05/2026"]);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  it("a choice replaces text that was wrong, also when it is the date from before", () => {
    const input = field();
    write(input, "nonsense");
    click(named("Open calendar"));
    expect(input.getAttribute("aria-invalid")).toBe("true");
    click($("td[data-date='2026-12-24']"));
    expect([input.value, input.getAttribute("aria-invalid")]).toEqual(["24/12/2026", null]);
  });

  it("opens with Alt and the arrow, and Escape goes back to the text", () => {
    const input = field();
    input.focus();
    press(input, "ArrowDown", { altKey: true });
    expect((document.activeElement as HTMLElement).dataset.date).toBe("2026-12-26");
    press(document.activeElement!, "Escape");
    expect(document.activeElement).toBe(input);
  });

  it("comes from the bottom of a phone", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.startsWith("not all and (min-width:40rem)"), addEventListener: () => {}, removeEventListener: () => {} }));
    field();
    click(named("Open calendar"));
    expect($<HTMLDialogElement>("dialog").open).toBe(true);
    expect(box.querySelector("[popover]")).toBeNull();
    click($("td[data-date='2026-12-24']"));
    expect([value.value, $<HTMLDialogElement>("dialog").open]).toEqual(["2026-12-24", false]);
  });

  it("works inside a dialog without closing it", () => {
    const open = mutableStateOf(true);
    show(() => Dialog({ open: open.value, onDismissRequest: () => (open.value = false), label: "Form" }, () => {
      DatePickerField({ label: "Birthday", value: value.value, onValueChange: (d) => (value.value = d) });
    }));
    click(named("Open calendar"));
    press(document.activeElement!, "Escape");
    expect([open.value, named("Open calendar").getAttribute("aria-expanded")]).toEqual([true, "false"]);
  });

  it("cannot be used while disabled, and is then not sent", () => {
    const input = field({ enabled: false, name: "birthday", value: "2026-12-26" });
    expect([input.disabled, named("Open calendar").hasAttribute("disabled"), box.querySelector("[type=hidden]")]).toEqual([true, true, null]);
  });
});

describe("the arithmetic of a dial", () => {
  const options = { part: "hour", isHour12: false, isPm: false, minuteStep: 1 } as const;
  const at = (degrees: number, radius: number): [number, number] => [Math.sin((degrees * Math.PI) / 180) * radius, -Math.cos((degrees * Math.PI) / 180) * radius];

  it("finds the hour on both rings", () => {
    for (let hour = 0; hour < 24; hour++) expect(dialValueAt(...at(dialAngle(hour, "hour"), hour < 12 ? 0.4 : 0.26), options)).toBe(hour);
    expect(dialValueAt(...at(355, 0.4), options)).toBe(0);
  });
  it("keeps to the half of the day with twelve hours", () => {
    expect([dialValueAt(...at(210, 0.2), { ...options, isHour12: true, isPm: true }), dialValueAt(...at(0, 0.4), { ...options, isHour12: true })]).toEqual([19, 0]);
  });
  it("finds every minute, or only the steps", () => {
    for (let minute = 0; minute < 60; minute++) expect(dialValueAt(...at(minute * 6, 0.4), { ...options, part: "minute" })).toBe(minute);
    expect([dialValueAt(...at(100, 0.4), { ...options, part: "minute", minuteStep: 15 }), dialValueAt(...at(359, 0.4), { ...options, part: "minute", minuteStep: 15 })]).toEqual([15, 0]);
  });
  it("puts numbers in the same place on every computer", () => {
    expect([dialPlace(0, 0.4), dialPlace(90, 0.4), dialPlace(30, 0.26)]).toEqual([{ left: "50%", top: "10%" }, { left: "90%", top: "50%" }, { left: "63%", top: "27.48%" }]);
  });
  it("steps and rounds minutes", () => {
    expect([stepMinute(7, 1, 15), stepMinute(7, -1, 15), stepMinute(45, 1, 15), stepMinute(0, -1, 15), stepMinute(59, 1, 1)]).toEqual([15, 0, 0, 45, 0]);
    expect([roundMinute(58, 15), roundMinute(8, 15), roundMinute(59, 7)]).toEqual([45, 15, 56]);
  });
  it("knows when a number is finished", () => {
    expect([typePart("1", "hour", false), typePart("3", "hour", false), typePart("19", "hour", false), typePart("29", "hour", false)])
      .toEqual([{ text: "1", done: null }, { text: "3", done: 3 }, { text: "19", done: 19 }, { text: "9", done: 9 }]);
    expect([typePart("1", "hour", true).done, typePart("2", "hour", true).done, typePart("0", "hour", true).done, typePart("5", "minute", false).done, typePart("6", "minute", false).done])
      .toEqual([null, 2, null, null, 6]);
  });
});

describe("TimePicker", () => {
  const value = mutableStateOf<LocalTime | null>(null);
  beforeEach(() => { value.value = null; });
  const picker = (props: Partial<TimePickerProps> = {}, locale?: string) => {
    show(() => TimePicker({ label: "Starts at", value: value.value, onValueChange: (t) => (value.value = t), ...props }), locale);
    const [hour, minute] = box.querySelectorAll<HTMLInputElement>("[role=spinbutton]");
    return { hour, minute };
  };

  it("typing goes from the hour to the minute by itself", () => {
    const { hour, minute } = picker();
    hour.focus();
    write(hour, "1");
    expect([value.value, document.activeElement]).toEqual([null, hour]);
    write(hour, "19");
    expect(document.activeElement).toBe(minute);
    write(minute, "30");
    expect([value.value, hour.value, minute.value]).toEqual(["19:30", "19", "30"]);
    expect([hour.getAttribute("aria-valuenow"), hour.getAttribute("aria-valuemax"), hour.getAttribute("aria-label")]).toEqual(["19", "23", "Hours"]);
  });

  it("changes with the arrow keys, around midnight too", () => {
    value.value = "23:45";
    const { hour, minute } = picker({ minuteStep: 15 });
    press(minute, "ArrowUp");
    expect(value.value).toBe("23:00");
    press(hour, "ArrowUp");
    expect(value.value).toBe("00:00");
    press(hour, "PageDown");
    expect(value.value).toBe("21:00");
  });

  it("stays within the limits and the steps", () => {
    value.value = "09:30";
    const { hour, minute } = picker({ min: "09:15", max: "17:00", minuteStep: 15 });
    press(hour, "ArrowDown");
    expect(value.value).toBe("09:15");
    minute.focus();
    write(minute, "50");
    expect(value.value).toBe("09:45");
    hour.focus();
    write(hour, "17");
    expect(value.value).toBe("17:00");
  });

  it("uses twelve hours where the language does", () => {
    const { hour, minute } = picker({}, "en-US");
    click(named("PM"));
    expect(value.value).toBeNull();
    hour.focus();
    write(hour, "7");
    write(minute, "30");
    expect([value.value, hour.value]).toEqual(["19:30", "07"]);
    click(named("AM"));
    expect(value.value).toBe("07:30");
    hour.focus();
    write(hour, "12");
    expect([value.value, hour.value]).toEqual(["00:30", "12"]);
  });

  it("an hour alone is a whole hour once the picker is left", () => {
    const { hour } = picker();
    hour.focus();
    write(hour, "7");
    expect(value.value).toBeNull();
    const outside = document.createElement("button");
    document.body.append(outside);
    outside.focus();
    flushSync();
    expect(value.value).toBe("07:00");
  });

  it("emptying a part takes the time away", () => {
    value.value = "19:30";
    const { minute } = picker();
    write(minute, "");
    expect(value.value).toBeNull();
    write(minute, "45");
    expect(value.value).toBe("19:45");
  });

  it("the dial works by finger and by keyboard", () => {
    value.value = "19:30";
    const { hour } = picker({ dial: true });
    const dial = () => $<HTMLElement>("[role=slider]");
    expect([dial().getAttribute("aria-label"), dial().getAttribute("aria-valuetext"), hour.getAttribute("inputmode")]).toEqual(["Hours", "19.30", "none"]);
    dial().getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200 }) as DOMRect;
    const finger = (type: string, x: number, y: number) => { dial().dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerId: 1 })); flushSync(); };
    // Three o'clock on the outer ring, then further to six.
    finger("pointerdown", 180, 100);
    expect(value.value).toBe("03:30");
    finger("pointermove", 100, 180);
    expect(value.value).toBe("06:30");
    finger("pointerup", 100, 180);
    expect(dial().getAttribute("aria-label")).toBe("Minutes");
    press(dial(), "ArrowRight");
    expect(value.value).toBe("06:31");
    press(dial(), "Home");
    expect(value.value).toBe("06:00");
    click(named("Type the time"));
    expect([box.querySelector("[role=slider]"), hour.getAttribute("inputmode")]).toEqual([null, "numeric"]);
  });

  it("refuses limits that go over midnight", () => {
    expect(() => picker({ min: "22:00", max: "06:00" })).toThrow("A span over midnight is not supported.");
  });
});

describe("TimePickerField", () => {
  const value = mutableStateOf<LocalTime | null>(null);
  beforeEach(() => { value.value = null; });
  const field = (props: Partial<TimePickerFieldProps> = {}, locale?: string) => {
    show(() => TimePickerField({ label: "Starts at", value: value.value, onValueChange: (t) => (value.value = t), ...props }), locale);
    return $("input:not([type=hidden])");
  };

  it("reads and writes times as in the language", () => {
    const input = field();
    write(input, "1930");
    leave(input);
    expect([value.value, input.value]).toEqual(["19:30", "19.30"]);
    app!.dispose();
    const english = field({}, "en-US");
    expect(english.value).toBe("7:30 PM");
    write(english, "8:15 am");
    expect(value.value).toBe("08:15");
  });

  it("says what is wrong", () => {
    const input = field({ min: "09:00", max: "17:00", minuteStep: 15 });
    const error = (text: string) => {
      write(input, text);
      leave(input);
      return document.getElementById(input.getAttribute("aria-describedby")!)!.textContent;
    };
    expect([error("8:00"), error("18:00"), error("9:07"), error("late")]).toEqual(["too-early 09.00", "too-late 17.00", "unavailable", "unparsable"]);
  });

  it("changes along with the picker, which stays open until it is confirmed", () => {
    value.value = "19:30";
    const input = field();
    click(named("Choose time"));
    const hour = $("[role=spinbutton]");
    expect(document.activeElement).toBe(hour);
    press(hour, "ArrowUp");
    expect([value.value, input.value]).toEqual(["20:30", "20.30"]);
    click(named("OK"));
    expect(named("Choose time").getAttribute("aria-expanded")).toBe("false");
  });

  it("Enter in the picker finishes the time instead of sending the form", () => {
    field();
    click(named("Choose time"));
    const hour = $("[role=spinbutton]");
    write(hour, "1");
    expect(press(hour, "Enter").defaultPrevented).toBe(true);
    expect([value.value, named("Choose time").getAttribute("aria-expanded"), document.activeElement]).toEqual(["01:00", "false", named("Choose time")]);
  });

  it("is the browser's own field until there is JavaScript", () => {
    const { html } = renderToString(inApp(() => TimePickerField({ label: "Starts at", name: "start", value: "19:30", minuteStep: 15 })));
    expect(html).toMatch(/<input[^>]*type="time"/);
    expect(html).toMatch(/<input[^>]*step="900"/);
  });
});

describe("DateTimePickerField", () => {
  const value = mutableStateOf<LocalDateTime | null>(null);
  let changes: (LocalDateTime | null)[] = [];
  beforeEach(() => { value.value = null; changes = []; });
  const field = (props: Partial<DateTimePickerFieldProps> = {}, locale?: string) => {
    show(() => DateTimePickerField({ label: "Starts", value: value.value, onValueChange: (v) => { changes.push(v); value.value = v; }, ...props }), locale);
    const [date, time] = box.querySelectorAll<HTMLInputElement>("input:not([type=hidden])");
    return { date, time };
  };
  const fill = (input: HTMLInputElement, text: string) => { write(input, text); leave(input); };

  it("has a value once both halves are there, and forgets both together", () => {
    const { date, time } = field({ name: "start" });
    fill(date, "27/12/2026");
    expect([changes, date.value]).toEqual([[], "27/12/2026"]);
    fill(time, "19:30");
    expect(value.value).toBe("2026-12-27T19:30");
    expect([$("[name=start-date]").value, $("[name=start-time]").value]).toEqual(["2026-12-27", "19:30"]);
    fill(time, "");
    expect([value.value, date.value]).toEqual([null, "27/12/2026"]);
    fill(time, "20:00");
    value.value = null;
    flushSync();
    expect([date.value, time.value]).toEqual(["", ""]);
  });

  it("is one group with a name for each half", () => {
    const { date, time } = field();
    const group = $<HTMLElement>("[role=group]");
    expect(document.getElementById(group.getAttribute("aria-labelledby")!)!.textContent).toBe("Starts");
    expect([date.getAttribute("aria-label"), time.getAttribute("aria-label")]).toEqual(["Date", "Time"]);
  });

  it("checks the two together", () => {
    const problems: unknown[] = [];
    const { date, time } = field({ min: "2026-12-26T18:00", max: "2027-12-31T23:00", onProblemChange: (p) => problems.push(p) });
    fill(time, "08:00");
    fill(date, "26/12/2026");
    expect(value.value).toBeNull();
    expect(box.textContent).toContain("too-early 26 Desember 2026 pukul 18.00");
    expect([date.getAttribute("aria-invalid"), time.value]).toEqual(["true", "08.00"]);
    fill(date, "27/12/2026");
    expect([value.value, problems]).toEqual(["2026-12-27T08:00", ["too-early", null]]);
  });

  it("refuses a time that the clock skips, and names the time zone", () => {
    const { date, time } = field({ timeZone: "Europe/Berlin", showTimeZone: true }, "en-GB");
    expect(box.textContent).toContain("CET (Europe/Berlin)");
    fill(date, "29/03/2026");
    fill(time, "02:30");
    expect([value.value, box.textContent!.includes("unavailable")]).toEqual([null, true]);
    fill(time, "03:30");
    expect(value.value).toBe("2026-03-29T03:30");
    expect(box.textContent).toContain("CEST (Europe/Berlin)");
  });

  it("exported HTML does not show the time zone of the computer that built it", () => {
    const { html } = renderToString(inApp(() => DateTimePickerField({ label: "Starts", showTimeZone: true })));
    expect(html).not.toMatch(/WIB|GMT|UTC/);
  });
});

describe("state that comes back after a reload", () => {
  it("keeps the chosen values and the month on screen", () => {
    const visit = (saved: SavedValues = {}) => {
      const registry = new SaveableStateRegistry();
      registry.restore(saved);
      const states: { date?: ReturnType<typeof rememberDatePickerState>; range?: ReturnType<typeof rememberDateRangePickerState>; time?: ReturnType<typeof rememberTimePickerState> } = {};
      app = renderComposable(box, () => CompositionLocalProvider([LocalSaveableStateRegistry.provides(registry)], () => {
        states.date = rememberDatePickerState();
        states.range = rememberDateRangePickerState({ initialRange: { start: "2020-01-01", end: null } });
        states.time = rememberTimePickerState("08:00");
      }));
      return { registry, states };
    };
    const first = visit();
    first.states.date!.selectedDate = "2026-12-26";
    first.states.date!.displayedMonth = "2027-03-15";
    first.states.range!.selectedRange = { start: "2026-12-24", end: "2026-12-26" };
    first.states.time!.selectedTime = "19:30";
    const saved = JSON.parse(JSON.stringify(first.registry.performSave()));
    app!.dispose();
    const { date, range, time } = visit(saved).states;
    expect([date!.selectedDate, date!.displayedMonth]).toEqual(["2026-12-26", "2027-03-01"]);
    expect([range!.selectedRange, range!.displayedMonth, time!.selectedTime]).toEqual([{ start: "2026-12-24", end: "2026-12-26" }, "2026-12-01", "19:30"]);
  });
});
