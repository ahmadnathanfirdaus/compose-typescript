import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BasicButton, BasicPopup, BasicText, Modifier, flushSync, mutableStateOf, renderComposable, renderToString, type Composition, type Content,
} from "../src/framework.ts";
import {
  BasicCalendar, BasicDateField, BasicDateTimeField, BasicPickerInput, BasicTimeDial, BasicTimeField, BasicTimeInput, BasicTimeList, BasicTimePicker, rememberDateFieldSelection, rememberDateRangeSelection,
  rememberDateSelection, rememberDateTimeHalves, rememberMultipleDateSelection, weekAround, type BasicCalendarProps, type BasicDateFieldProps, type BasicTimePickerProps, type DateRange, type DialHand,
  type LocalDate, type LocalDateTime, type LocalTime,
} from "../src/date/index.ts";
import { LABELS as labels } from "./date-labels.ts";

const today = "2026-12-26";
let box: HTMLElement;
let app: Composition | undefined;
beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-26T05:00:00Z") });
  document.documentElement.lang = "en-US";
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  document.documentElement.removeAttribute("lang");
  document.body.replaceChildren();
  vi.useRealTimers();
});
const show = (content: Content) => { app = renderComposable(box, content); };
const $ = <E extends HTMLElement = HTMLElement>(selector: string) => box.querySelector<E>(selector)!;
const all = (selector: string) => [...box.querySelectorAll<HTMLElement>(selector)];
const day = (date: string) => $(`td[data-date="${date}"]`);
const button = (name: string) => all("button").find((b) => (b.getAttribute("aria-label") ?? b.textContent)!.startsWith(name))!;
const click = (el: Element) => { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); flushSync(); };
const press = (key: string, init: KeyboardEventInit = {}) => {
  document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
  flushSync();
};
const write = (el: HTMLInputElement, text: string) => {
  el.value = text;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};
const leave = (el: HTMLElement) => { el.dispatchEvent(new FocusEvent("blur")); flushSync(); };

describe("BasicCalendar", () => {
  const value = mutableStateOf<LocalDate | null>(null);
  beforeEach(() => { value.value = null; });
  const Calendar = (p: Partial<BasicCalendarProps> = {}) => BasicCalendar({
    label: "Delivery", labels, today, locale: "en-US", selection: rememberDateSelection({ value: value.value, onValueChange: (next) => (value.value = next) }), ...p,
  });

  it("is a grid with names, one Tab stop, and marks that screen readers know", () => {
    value.value = "2026-12-10";
    show(() => Calendar({ max: "2026-12-28" }));
    expect([$("[role=group]").getAttribute("aria-label"), $("table").getAttribute("role"), $("table").getAttribute("aria-label")]).toEqual(["Delivery", "grid", "December 2026"]);
    expect(all("thead th").map((th) => th.getAttribute("aria-label"))[0]).toBe("Sunday");
    expect(all("td[tabindex='0']").map((td) => td.dataset.date)).toEqual(["2026-12-10"]);
    expect([day("2026-12-10").getAttribute("aria-selected"), day(today).getAttribute("aria-current"), day("2026-12-29").getAttribute("aria-disabled")]).toEqual(["true", "date", "true"]);
    expect(day("2026-12-24").getAttribute("aria-label")).toBe("Thursday, December 24, 2026");
  });

  it("exported HTML is the same as the first composition, and has the size of a month without a date", () => {
    const App = () => BasicCalendar({ label: "Delivery", labels, locale: "en-US", selection: rememberDateSelection() });
    const { html, css } = renderToString(App);
    expect([html.match(/<td/g)!.length, /20\d\d/.test(html)]).toEqual([42, false]);
    expect(css.match(/#[\da-f]{3,8}\b|rgba?\(|oklch\(/g)).toBeNull();
    box.innerHTML = html;
    const before = all("table,button,[role=group]");
    show(App);
    expect(all("table,button,[role=group]")).toEqual(before);
    expect($("table").getAttribute("aria-label")).toBe("December 2026");
  });

  it("goes through days, months, and years with the keys, and chooses with Enter", () => {
    show(() => Calendar());
    day(today).focus();
    press("ArrowRight");
    press("PageDown");
    press("PageUp", { shiftKey: true });
    expect([(document.activeElement as HTMLElement).dataset.date, $("table").getAttribute("aria-label")]).toEqual(["2026-01-27", "January 2026"]);
    press("Home");
    press("Enter");
    expect(value.value).toBe("2026-01-25");
  });

  it("draws the header that it is given, with buttons that behave", () => {
    show(() => Calendar({
      min: "2026-12-05",
      header: ({ title, isChoosing, titleButton, previous, next }) => {
        BasicButton(titleButton, () => BasicText(`${title} ${isChoosing}`));
        if (previous) BasicButton(previous, () => BasicText("<"));
        if (next) BasicButton(next, () => BasicText(">"));
      },
    }));
    expect([button("Previous month").getAttribute("aria-disabled"), button("Previous month").hasAttribute("disabled")]).toEqual(["true", false]);
    click(button("Next month"));
    expect($("button").textContent).toBe("January 2027 false");
    click($("button"));
    expect([$("button").textContent, $("button").getAttribute("aria-expanded"), $("[role=listbox]").getAttribute("aria-label"), button("Next month")]).toEqual(["January 2027 true", "true", "Year", undefined]);
    click($("[role=option][data-value='2028']"));
    click($("[role=option][data-value='3']"));
    expect($("table").getAttribute("aria-label")).toBe("March 2028");
  });

  it("tells about every day, for its look", () => {
    const range: DateRange = { start: "2026-12-10", end: "2026-12-12" };
    show(() => Calendar({
      selection: rememberDateRangeSelection({ value: range, today }),
      dayModifier: (_, state) => Modifier.attr("data-state", Object.entries(state).filter(([, on]) => on).map(([name]) => name).join(" ")),
    }));
    const states = ["2026-12-10", "2026-12-11", "2026-12-12", today].map((date) => day(date).firstElementChild!.getAttribute("data-state"));
    expect(states).toEqual(["isSelected isInRange isRangeStart isEnabled", "isInRange isEnabled", "isSelected isInRange isRangeEnd isEnabled", "isToday isEnabled"]);
  });

  it("chooses several days, and sends them with a form", () => {
    const days = mutableStateOf<LocalDate[]>([]);
    show(() => Calendar({ name: "off", selection: rememberMultipleDateSelection({ values: days.value, onValuesChange: (next) => (days.value = next), maxCount: 2 }) }));
    for (const date of ["2026-12-20", "2026-12-04", "2026-12-05"]) click(day(date));
    expect([days.value, $("table").getAttribute("aria-multiselectable"), day("2026-12-05").getAttribute("aria-disabled")]).toEqual([["2026-12-04", "2026-12-20"], "true", "true"]);
    expect(all("input[name=off]").map((el) => (el as HTMLInputElement).value)).toEqual(["2026-12-04", "2026-12-20"]);
  });

  it("chooses a range with two presses or with a preset, and sends both ends", () => {
    show(() => {
      const selection = rememberDateRangeSelection({ today, presets: [{ label: "This week", rangeOf: (now) => weekAround(now, 1) }] });
      for (const { label, isChosen, onClick } of selection.presets) BasicButton({ onClick }, () => BasicText(`${label} ${isChosen}`));
      Calendar({ name: "stay", selection });
    });
    const sent = () => ["stay-start", "stay-end"].map((name) => $<HTMLInputElement>(`[name=${name}]`).value);
    click(day("2026-12-08"));
    click(day("2026-12-10"));
    expect(sent()).toEqual(["2026-12-08", "2026-12-10"]);
    expect(day("2026-12-08").getAttribute("aria-label")).toBe("Tuesday, December 8, 2026, first day");
    click(button("This week false"));
    expect([sent(), button("This week true") !== undefined]).toEqual([["2026-12-21", "2026-12-27"], true]);
  });
});

describe("BasicTimePicker", () => {
  const value = mutableStateOf<LocalTime | null>(null);
  beforeEach(() => { value.value = null; });
  const picker = (p: Partial<BasicTimePickerProps> = {}, hands: DialHand[] = []) => show(() => BasicTimePicker(
    { label: "Starts at", labels, locale: "en-US", hour12: false, value: value.value, onValueChange: (next) => (value.value = next), ...p },
    ({ showsDial, toggleDial, isHour12, isPm, setPm, dayPeriods }) => {
      BasicTimeInput({ part: "hour" });
      BasicTimeInput({ part: "minute" });
      if (isHour12) BasicButton({ onClick: () => setPm(!isPm) }, () => BasicText(dayPeriods[isPm ? 1 : 0]));
      BasicButton({ onClick: toggleDial }, () => BasicText("Switch"));
      if (showsDial) BasicTimeDial({ hand: (hand) => { hands.push(hand); } });
    },
  ));
  const inputs = () => all("[role=spinbutton]") as HTMLInputElement[];

  it("has two spin buttons that take digits and arrow keys", () => {
    picker();
    const [hour, minute] = inputs();
    expect([$("[role=group]").getAttribute("aria-label"), hour.getAttribute("aria-label"), hour.getAttribute("aria-valuemax"), minute.getAttribute("aria-valuemax")]).toEqual(["Starts at", "Hours", "23", "59"]);
    hour.focus();
    write(hour, "7");
    expect(document.activeElement).toBe(minute);
    write(minute, "45");
    expect(value.value).toBe("07:45");
    press("ArrowUp");
    expect([value.value, minute.getAttribute("aria-valuenow")]).toEqual(["07:46", "46"]);
  });

  it("knows the halves of a day", () => {
    value.value = "19:30";
    picker({ hour12: true });
    expect([inputs()[0].value, inputs()[0].getAttribute("aria-valuemax")]).toEqual(["07", "12"]);
    click(button("PM"));
    expect(value.value).toBe("07:30");
  });

  it("has a dial that is a slider, from the hours to the minutes", () => {
    value.value = "19:30";
    const hands: DialHand[] = [];
    picker({ dial: true }, hands);
    const dial = $("[role=slider]");
    expect([dial.getAttribute("aria-valuenow"), dial.getAttribute("aria-valuetext"), hands.at(-1)]).toEqual(["19", "19:30", { value: 19, angle: 210, length: 0.26, left: "37%", top: "72.52%", isBetween: false }]);
    dial.focus();
    press("ArrowUp");
    press("Enter");
    press("ArrowUp");
    expect([value.value, dial.getAttribute("aria-label"), hands.at(-1)!.isBetween]).toEqual(["20:31", "Minutes", true]);
    click(button("Switch"));
    expect($("[role=slider]")).toBeNull();
  });

  it("only draws its parts inside of it", () => {
    expect(() => renderToString(() => BasicTimeInput({ part: "hour" }))).toThrow("have to be inside a BasicTimePicker");
  });
});

describe("BasicDateField", () => {
  const value = mutableStateOf<LocalDate | null>(null);
  beforeEach(() => { value.value = null; });
  const Field = (p: Partial<BasicDateFieldProps> = {}) => BasicDateField({
    labels, locale: "en-GB", today, name: "birthday", value: value.value, onValueChange: (next) => (value.value = next),
    picker: (field) => BasicPopup({ expanded: field.isOpen, onDismissRequest: field.close, label: "Birthday", anchor: field.anchor }, () => {
      BasicCalendar({ label: "Birthday", labels, locale: "en-GB", today, selection: rememberDateFieldSelection(field), autofocus: true });
    }), ...p,
  }, (field) => {
    BasicPickerInput({ label: "Birthday" });
    BasicButton(field.button, () => BasicText("Open"));
    if (field.problem) BasicText(field.problem, { as: "p" });
  });
  const input = () => $<HTMLInputElement>("input:not([type=hidden])");

  it("is the field of the browser in exported HTML, and the same element afterwards", () => {
    value.value = today;
    box.innerHTML = renderToString(Field).html;
    const before = input();
    expect([before.type, before.name, before.getAttribute("value"), button("Open calendar").getAttribute("aria-haspopup")]).toEqual(["date", "birthday", today, "dialog"]);
    show(Field);
    expect([input() === before, input().type, input().value, $<HTMLInputElement>("[type=hidden]").value]).toEqual([true, "text", "26/12/2026", today]);
  });

  it("reads what people type and paste, and says what is wrong once they leave", () => {
    show(() => Field({ max: "2026-12-31" }));
    write(input(), "3 March 2026");
    leave(input());
    expect([value.value, input().value]).toEqual(["2026-03-03", "03/03/2026"]);
    write(input(), "1/1/2027");
    expect($("p")).toBeNull();
    leave(input());
    expect([$("p").textContent, input().getAttribute("aria-invalid"), value.value]).toEqual(["too-late 31 December 2026", "true", null]);
  });

  it("opens a picker from its button and with Alt and the arrow, which gives a date back", () => {
    show(() => Field());
    click(button("Open calendar"));
    expect(button("Open calendar").getAttribute("aria-expanded")).toBe("true");
    click(day("2026-12-24"));
    expect([value.value, input().value, button("Open calendar, 24 December 2026").getAttribute("aria-expanded")]).toEqual(["2026-12-24", "24/12/2026", "false"]);
    input().focus();
    press("ArrowDown", { altKey: true });
    expect(button("Open calendar").getAttribute("aria-expanded")).toBe("true");
  });
});

describe("BasicTimeField", () => {
  it("reads a time, and takes one from its picker", () => {
    const value = mutableStateOf<LocalTime | null>(null);
    show(() => BasicTimeField({
      labels, locale: "de", value: value.value, onValueChange: (next) => (value.value = next),
      picker: ({ isOpen, choose }) => { if (isOpen) BasicButton({ onClick: () => choose("08:15", true) }, () => BasicText("Early")); },
    }, ({ button: opener }) => { BasicPickerInput({ label: "Time" }); BasicButton(opener, () => BasicText("Open")); }));
    write($<HTMLInputElement>("input"), "19.30");
    leave($("input"));
    expect([value.value, $<HTMLInputElement>("input").value]).toEqual(["19:30", "19:30"]);
    click(button("Choose time, 19:30"));
    click(button("Early"));
    expect([value.value, button("Early")]).toEqual(["08:15", undefined]);
  });
});

it("a date and a time make one value once both are there and allowed", () => {
  const changes: (LocalDateTime | null)[] = [];
  let halves!: ReturnType<typeof rememberDateTimeHalves>;
  show(() => {
    halves = rememberDateTimeHalves({ labels, locale: "en-US", today, min: "2026-12-24T10:00", timeZone: "Asia/Jakarta", showTimeZone: true, onValueChange: (next) => changes.push(next) });
    BasicText(halves.problem ?? "fine");
  });
  halves.date.onValueChange("2026-12-24");
  flushSync();
  expect([changes, halves.time.min, halves.timeZone]).toEqual([[], "10:00", "GMT+7 (Asia/Jakarta)"]);
  halves.time.onValueChange("09:00");
  flushSync();
  expect([changes, box.textContent]).toEqual([[], "too-early December 24, 2026 at 10:00 AM"]);
  halves.time.onValueChange("11:00");
  flushSync();
  expect([changes, box.textContent]).toEqual([["2026-12-24T11:00"], "fine"]);
});

describe("BasicDateTimeField", () => {
  const value = mutableStateOf<LocalDateTime | null>(null);
  beforeEach(() => { value.value = null; });
  const Field = (p: Partial<Parameters<typeof BasicDateTimeField>[0]> = {}) => BasicDateTimeField({ labels, today, locale: "en-US", value: value.value, onValueChange: (next) => (value.value = next), ...p }, ({ problem }) => {
    BasicPickerInput({ label: "Meeting" });
    if (problem) BasicText(problem, { as: "p" });
  });
  const type = (text: string) => { write($<HTMLInputElement>("input"), text); leave($("input")); return value.value; };

  it("finds out where the date ends and the time begins", () => {
    show(() => Field());
    expect(["12/24/2026, 3:30 PM", "12/24/2026 15:30", "Dec 24, 2026 3.30 pm", "2026-12-24T15:30", "24 dec 2026 1530"].map(type)).toEqual(Array(5).fill("2026-12-24T15:30"));
    // A year is no time, and a time alone is no date.
    expect(["24 dec 2026", "12/24/2026", "15:30"].map(type)).toEqual([null, null, null]);
    expect($("p").textContent).toBe("unparsable");
  });
  it("knows the limits of both together, days that are taken, and minutes that are not offered", () => {
    show(() => Field({ min: "2026-12-24T10:00", isSelectable: (day) => day !== "2026-12-25", minuteStep: 15 }));
    const problemOf = (text: string) => { type(text); return $("p")?.textContent; };
    expect(["12/24/2026 9:00 AM", "12/25/2026 9:00 AM", "12/26/2026 9:10 AM", "12/26/2026 9:15 AM"].map(problemOf)).toEqual(["too-early December 24, 2026 at 10:00 AM", "unavailable", "unavailable", undefined]);
  });
  it("is the field of the browser for as long as there is no script", () => {
    value.value = "2026-12-24T15:30";
    expect(renderToString(() => Field({ name: "at" })).html).toMatch(/type="datetime-local"/);
  });
});

describe("BasicTimeList", () => {
  const value = mutableStateOf<LocalTime | null>("15:30");
  beforeEach(() => { value.value = "15:30"; });
  it("is a list for each part, with one stop for Tab and the arrow keys, and only offers what is possible", () => {
    show(() => BasicTimePicker({ label: "Starts at", labels, locale: "en-US", min: "09:20", value: value.value, onValueChange: (next) => (value.value = next) }, () => {
      BasicTimeList({ part: "hour" }); BasicTimeList({ part: "minute", minuteStep: 10 }); BasicTimeList({ part: "dayPeriod" });
    }));
    const lists = all("[role=listbox]");
    const options = (i: number) => [...lists[i].querySelectorAll<HTMLElement>("[role=option]")];
    expect(options(0).map((o) => o.textContent).slice(0, 3)).toEqual(["12", "01", "02"]);
    expect(options(1).map((o) => o.textContent)).toEqual(["00", "10", "20", "30", "40", "50"]);
    expect(lists.map((list) => list.querySelectorAll("[tabindex='0']").length)).toEqual([1, 1, 1]);
    options(1)[3].focus();
    press("ArrowDown");
    expect(document.activeElement!.textContent).toBe("40");
    click(document.activeElement!);
    expect(value.value).toBe("15:40");
    click(options(2)[0]);
    // 3:40 AM is too early.
    expect(value.value).toBe("09:20");
    expect(options(0).filter((o) => o.getAttribute("aria-disabled") === "true")).toHaveLength(9);
  });
});

it("a calendar can have other names for its days, and says from where a month came", () => {
  show(() => BasicCalendar({ label: "Day", labels, today, locale: "en-US", weekdayStyle: "narrow", yearsPerRow: 3, min: "2020-01-01", max: "2030-01-01", selection: rememberDateSelection() }));
  expect(all("thead th").map((th) => th.textContent).join("")).toBe("SMTWTFS");
  const calendar = $("[data-k-cal]");
  click(button("Next month"));
  expect(calendar.dataset.kCameFrom).toBe("next");
  click(button("January 2027"));
  expect([calendar.dataset.kCameFrom, $("[role=listbox]").style.gridTemplateColumns || "class"]).toEqual([undefined, "class"]);
});
