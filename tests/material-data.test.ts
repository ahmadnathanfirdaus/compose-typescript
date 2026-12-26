import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CompositionLocalProvider, DataTableState, flushSync, LocalDataTableLabels, Modifier, mutableStateOf, TreeState, type DataColumn, type TreeNode } from "../src/framework.ts";
import { LocalDateLabels, type DateRange, type LocalDate, type LocalDateTime, type LocalTime } from "../src/date/index.ts";
import { DataGrid, RichTreeView, SvgIcon, Typography, type DataGridProps, type RichTreeViewProps } from "../src/material/index.ts";
import {
  DateCalendar, DatePicker, DateRangeCalendar, DateRangePicker, DateTimePicker, MultiSectionDigitalClock, StaticDatePicker, StaticTimePicker, TimeClock, TimePicker, type DatePickerProps,
} from "../src/material/date/index.ts";
import { checkLook, disposeAll, render, show, stylesOf } from "./material-looks.ts";

const today = "2026-12-26" as const;
beforeEach(() => { document.documentElement.lang = "en-US"; });
afterEach(() => {
  disposeAll();
  document.body.replaceChildren();
  document.documentElement.removeAttribute("lang");
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const none = () => {};
const icon = () => SvgIcon("M4 12h16");
const $ = <E extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<E>(selector)!;
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const nameOf = (el: Element) => el.getAttribute("aria-label") ?? el.textContent!;
const button = (name: string) => all("button").find((b) => nameOf(b).startsWith(name))!;
const click = (el: Element, init: MouseEventInit = {}) => { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init })); flushSync(); };
const press = (key: string, init: KeyboardEventInit = {}) => { document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })); flushSync(); };
const write = (el: HTMLInputElement, text: string) => { el.value = text; el.dispatchEvent(new Event("input", { bubbles: true })); flushSync(); };
const leave = (el: HTMLElement) => { el.dispatchEvent(new FocusEvent("blur")); flushSync(); };

const files: TreeNode[] = [{ id: "src", label: "src", children: [{ id: "main", label: "main.ts" }, { id: "app", label: "app", children: [{ id: "menu", label: "menu.ts" }] }] }, { id: "readme", label: "readme" }, { id: "off", label: "off", enabled: false }];
const tree = (p: Partial<RichTreeViewProps> = {}) => RichTreeView({ contentDescription: "Files", nodes: files, state: new TreeState(["src"]), ...p });
const TREE = ["container", "content", "icon"];
checkLook("RichTreeView", { name: "richTreeView", draw: (p) => tree({ itemIcon: icon, ...p }), colors: TREE, parts: ["content", "iconContainer", "icon", "label"] });
checkLook("RichTreeView with something chosen", { name: "richTreeView", draw: (p) => tree({ selected: ["src"], checked: ["src"], ...p }), colors: [...TREE, "selected"], parts: ["content", "iconContainer", "checkbox", "label"] });

const words = { contentDescription: "Day" };
checkLook("DateCalendar", {
  name: "dateCalendar", draw: (p) => DateCalendar({ ...words, today, value: "2026-12-10", ...p }), colors: ["selected", "container", "content", "weekDay", "selectedContent", "today"],
  parts: ["calendarHeader", "switchViewButton", "previousIconButton", "nextIconButton", "weekDayLabel", "day"],
});
checkLook("DateCalendar with its years", { name: "dateCalendar", draw: (p) => DateCalendar({ ...words, today, value: "2026-12-10", min: "2020-01-01", max: "2030-01-01", initialView: "years", ...p }), colors: ["selected", "container"], parts: ["choice"] });
checkLook("DateRangeCalendar", { name: "dateCalendar", draw: (p) => DateRangeCalendar({ ...words, today, value: { start: "2026-12-10", end: null }, ...p }), colors: ["selected"], parts: ["day"] });
checkLook("TimeClock", {
  name: "timeClock", draw: (p) => TimeClock({ ...words, value: "15:32", hour12: true, ...p }), colors: ["selected", "container", "content", "clock", "selectedContent"], parts: ["clock", "pin", "pointer", "thumb", "number", "arrowSwitcher", "ampmButton"],
});
checkLook("MultiSectionDigitalClock", { name: "multiSectionDigitalClock", draw: (p) => MultiSectionDigitalClock({ ...words, value: "15:30", ...p }), colors: ["selected", "container", "content", "border", "selectedContent"], parts: ["section", "item"] });
// The field of the browser becomes one of ours as soon as the script is there, as with whatever opens above the page.
const opens = true;
const FIELD = ["container", "content", "border", "focused", "label", "icon", "error", "helperText"];
const FIELD_PARTS = ["label", "field", "input", "outline", "endAdornment", "helperText", "openPickerButton"];
checkLook("DatePicker", { name: "datePicker", draw: (p) => DatePicker({ label: "Birthday", today, value: "2026-12-10", helperText: "Help", ...p }), colors: FIELD, parts: FIELD_PARTS, opens });
checkLook("TimePicker", { name: "timePicker", draw: (p) => TimePicker({ label: "Starts at", value: "15:30", helperText: "Help", ...p }), colors: FIELD, parts: FIELD_PARTS, opens });
checkLook("DateTimePicker", { name: "dateTimePicker", draw: (p) => DateTimePicker({ label: "Meeting", today, value: "2026-12-10T15:30", helperText: "Help", ...p }), colors: FIELD, parts: FIELD_PARTS, opens });
checkLook("DateRangePicker", { name: "dateRangePicker", draw: (p) => DateRangePicker({ label: "Stay", today, value: { start: "2026-12-10", end: null }, ...p }), colors: ["border", "container", "content", "label", "icon"], parts: ["label", "field", "input", "openPickerButton"], opens });

interface Row { id: number; name: string; city: string; total: number }
const rows: Row[] = [["Budi", "Medan", 30], ["Ana", "Jakarta", 120], ["Citra", "Medan", 9]].map(([name, city, total], i) => ({ id: i + 1, name: name as string, city: city as string, total: total as number }));
const columns: DataColumn<Row>[] = [
  { id: "name", header: "Name", value: (r) => r.name, filter: { type: "text" } }, { id: "city", header: "City", value: (r) => r.city, groupable: true, filter: { type: "choice", options: [{ value: "Medan", label: "Medan" }, { value: "Jakarta", label: "Jakarta" }] } },
  { id: "total", header: "Total", align: "end", value: (r) => r.total, filter: { type: "range" }, footer: (own) => own.reduce((sum, r) => sum + r.total, 0) },
];
const grid = (p: Partial<DataGridProps<Row>> = {}) => DataGrid<Row>({ caption: "Orders", rows, rowKey: (r) => r.id, columns, ...p });
checkLook("DataGrid", {
  name: "dataGrid", draw: (p) => grid({ showToolbar: true, pagination: {}, selectable: true, ...p }), colors: ["container", "content", "border", "header", "selected"], parts: ["toolbar", "main", "columnHeaders", "columnHeader", "row", "cell", "summary", "footerContainer"],
});
const [grouped, chosen] = [new DataTableState({ initialGroupBy: "city" }), new DataTableState()];
chosen.selectRows([1]);
checkLook("DataGrid with groups", { name: "dataGrid", draw: (p) => grid({ state: grouped, ...p }), colors: ["content"], parts: ["groupRow", "summary"] });
// How many are chosen is read aloud once the script is there.
checkLook("DataGrid with chosen rows", { name: "dataGrid", draw: (p) => grid({ state: chosen, selectable: true, ...p }), colors: ["selected"], parts: ["selectionBar"], opens });

describe("RichTreeView", () => {
  it("is a tree with names, levels, and marks", () => {
    show(() => tree({ checked: ["main"] }));
    expect($("[role=tree]").getAttribute("aria-label")).toBe("Files");
    expect(all("[role=treeitem]").map((row) => [row.textContent, row.getAttribute("aria-level"), row.getAttribute("aria-expanded"), row.getAttribute("aria-checked"), row.getAttribute("aria-disabled")])).toEqual([
      ["src", "1", "true", "mixed", null], ["main.ts", "2", null, "true", null], ["app", "2", "false", "false", null], ["readme", "1", null, "false", null], ["off", "1", null, "false", "true"],
    ]);
  });
  it("goes through its items with the arrow keys, and opens and closes them", () => {
    show(() => tree({ animationSpec: null }));
    $("[role=tree]").focus();
    press("ArrowDown"); press("ArrowDown"); press("ArrowRight");
    expect(all("[role=treeitem]").map((row) => row.dataset.kNode)).toEqual(["src", "main", "app", "menu", "readme", "off"]);
    press("ArrowRight");
    expect((document.activeElement as HTMLElement).dataset.kNode).toBe("menu");
  });
  it("changes a name in its place, with F2", () => {
    const onRename = vi.fn();
    show(() => tree({ onRename }));
    $("[data-k-node=main]").focus();
    press("F2");
    const field = $<HTMLInputElement>("[role=tree] input");
    expect(field.getAttribute("aria-label")).toBe("New name for main.ts");
    write(field, "index.ts");
    press("Enter");
    expect(onRename.mock.calls[0][1]).toBe("index.ts");
  });
  it("says that a branch is on its way, and shows with an icon too that it failed", async () => {
    let fail = none;
    show(() => tree({ nodes: [{ id: "far", label: "far", isBranch: true }], state: new TreeState(), loadChildren: () => new Promise((_, no) => { fail = () => no(new Error("gone")); }) }));
    click($("[data-k-node=far]"));
    expect([$("[data-k-node=far]").getAttribute("aria-busy"), all("[data-m-spinner]").length]).toEqual(["true", 1]);
    fail();
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    flushSync();
    expect([all("[data-m-spinner]").length, all("[data-k-node=far] svg").length]).toEqual([0, 2]);
  });
  it("moves deeper levels in without a border, which contrast themes would show", () => {
    expect(render(() => tree({ itemChildrenIndentation: 20 })).css).toMatch(/margin-inline-start:16px/);
    expect(render(() => tree()).css).not.toMatch(/border-inline-start/);
  });
});

describe("DateCalendar", () => {
  const value = mutableStateOf<LocalDate | null>("2026-12-10");
  const draw = (p = {}) => DateCalendar({ ...words, today, value: value.value, onValueChange: (next) => { value.value = next; }, ...p });
  beforeEach(() => { value.value = "2026-12-10"; });
  it("is a grid with names for every day, and one stop for Tab", () => {
    show(() => draw());
    expect([$("[role=group]").getAttribute("aria-label"), $("[role=grid]").getAttribute("aria-label")]).toEqual(["Day", "December 2026"]);
    expect(all("thead th").map((th) => [th.textContent, th.getAttribute("aria-label")])[0]).toEqual(["S", "Sunday"]);
    expect(all("td[tabindex='0']").map(nameOf)).toEqual(["Thursday, December 10, 2026"]);
    expect(all("button").map(nameOf)).toEqual(["December 2026, Choose month and year", "Previous month", "Next month"]);
  });
  it("chooses with the keyboard, and says from where another month came", () => {
    show(() => draw());
    const calendar = $("[data-m-cal]");
    $("td[tabindex='0']").focus();
    press("ArrowRight"); press("Enter");
    expect(value.value).toBe("2026-12-11");
    expect(calendar.dataset.kCameFrom).toBeUndefined();
    press("PageDown");
    expect([$("[role=grid]").getAttribute("aria-label"), calendar.dataset.kCameFrom]).toEqual(["January 2027", "next"]);
    click(button("Previous month"));
    expect(calendar.dataset.kCameFrom).toBe("previous");
    click(button("December 2026"));
    expect(calendar.dataset.kCameFrom).toBeUndefined();
    expect($("[role=listbox]").style.cssText + stylesOf(() => draw({ initialView: "years" }), "div").width).toContain("320px");
  });
  it("takes the words of the app, and has English ones for the rest", () => {
    show(() => CompositionLocalProvider([LocalDateLabels.provides({ nextMonth: "Bulan berikutnya" })], () => draw({ labels: { previousMonth: "Back" } })));
    expect(all("button").map(nameOf).slice(1)).toEqual(["Back", "Bulan berikutnya"]);
  });
  it("has its buttons next to each other", () => {
    const draw = () => DateRangeCalendar({ ...words, today, value: { start: today, end: null }, presets: [{ label: "Today", rangeOf: (day) => ({ start: day, end: day }) }] });
    expect(stylesOf(draw, 'div(?=[^>]*role="group")')["flex-direction"]).toBe("row");
  });
  it("offers ranges as buttons, and sends both days with a form", () => {
    const onValueChange = vi.fn();
    show(() => DateRangeCalendar({ ...words, today, value: { start: today, end: null }, onValueChange, startName: "from", endName: "to", presets: [{ label: "Today", rangeOf: (day) => ({ start: day, end: day }) }] }));
    click(button("Today"));
    expect(onValueChange).toHaveBeenCalledWith({ start: today, end: today });
    click($(`td[data-date="2026-12-28"]`));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: today, end: "2026-12-28" });
    expect($<HTMLInputElement>("input[name=from]").value).toBe(today);
  });
});

describe("clocks", () => {
  const time = mutableStateOf<LocalTime | null>("15:30");
  const shared = () => ({ contentDescription: "Starts at", value: time.value, onValueChange: (next: LocalTime | null) => { time.value = next; }, hour12: true });
  beforeEach(() => { time.value = "15:30"; });
  it("TimeClock goes from the hours to the minutes, also with its arrows, and knows AM and PM", () => {
    show(() => TimeClock(shared()));
    const dial = () => [$("[role=slider]").getAttribute("aria-label"), $("[role=slider]").getAttribute("aria-valuetext")];
    expect(dial()).toEqual(["Hours", "3:30 PM"]);
    $("[role=slider]").focus();
    press("ArrowUp"); press("Enter");
    expect(dial()).toEqual(["Minutes", "30"]);
    expect(button("Minutes").getAttribute("aria-disabled")).toBe("true");
    click(button("Hours"));
    expect(dial()[0]).toBe("Hours");
    expect(button("PM").getAttribute("aria-pressed")).toBe("true");
    click(button("AM"));
    expect(time.value).toBe("04:30");
  });
  it("MultiSectionDigitalClock has a list for each part", () => {
    show(() => MultiSectionDigitalClock({ ...shared(), max: "17:00" }));
    expect(all("[role=listbox]").map((list) => [nameOf(list), list.querySelector("[aria-selected=true]")!.textContent])).toEqual([["Hours", "03"], ["Minutes", "30"], ["AM or PM", "PM"]]);
    expect(all("[role=listbox]")[0].querySelectorAll("[aria-disabled=true]")).toHaveLength(6);
    click(all("[role=option]").find((o) => o.textContent === "45")!);
    click(all("[role=option]").find((o) => o.textContent === "AM")!);
    expect(time.value).toBe("03:45");
  });
  it("the static ones have what is chosen above them", () => {
    show(() => { StaticDatePicker({ label: "Birthday", today, value: today }); StaticTimePicker({ label: "Starts at", value: "15:30", hour12: true }); });
    expect($("[data-m-picker-toolbar]").textContent).toBe("BirthdaySat, Dec 26");
    expect(all("input").map((input) => (input as HTMLInputElement).value)).toEqual(["03", "30"]);
  });
});

describe("pickers", () => {
  /** What the framework takes for a phone. */
  const onPhone = () => vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.startsWith("not all"), media: query, addEventListener: none, removeEventListener: none }));
  const dialog = () => $("dialog,[role=dialog]");
  const date = mutableStateOf<LocalDate | null>(null);
  const picker = (p: Partial<DatePickerProps> = {}) => DatePicker({ label: "Birthday", today, value: date.value, onValueChange: (next) => { date.value = next; }, ...p });
  beforeEach(() => { date.value = null; });

  it("DatePicker reads what people type, and says what is wrong once they leave it", () => {
    show(() => picker({ max: today, name: "day", helperText: "As in your passport" }));
    const input = $<HTMLInputElement>("input[type=text]");
    expect(document.querySelector(`label[for="${input.id}"]`)!.textContent).toBe("Birthday");
    write(input, "12/24/2026");
    expect(date.value).toBe("2026-12-24");
    write(input, "12/28/2026");
    expect(input.getAttribute("aria-invalid")).not.toBe("true");
    leave(input);
    expect([input.getAttribute("aria-invalid"), document.getElementById(input.getAttribute("aria-describedby")!)!.textContent]).toEqual(["true", "Not after December 26, 2026"]);
  });
  it("opens a calendar next to the field, and closes with a day", () => {
    show(() => picker());
    click(button("Choose date"));
    expect(nameOf(dialog())).toBe("Birthday");
    click($(`td[data-date="2026-12-24"]`));
    expect([date.value, button("Choose date, December 24, 2026")?.getAttribute("aria-expanded")]).toEqual(["2026-12-24", "false"]);
  });
  it("on a phone nothing changes until it is confirmed", () => {
    onPhone();
    show(() => picker());
    click(button("Choose date"));
    expect(button("OK").hasAttribute("disabled")).toBe(true);
    click($(`td[data-date="2026-12-24"]`));
    expect([date.value, $("[data-m-picker-toolbar]").textContent]).toEqual([null, "BirthdayThu, Dec 24"]);
    click(button("OK"));
    expect(date.value).toBe("2026-12-24");
  });
  it("TimePicker takes a choice back with Cancel", () => {
    const time = mutableStateOf<LocalTime | null>("15:30");
    show(() => TimePicker({ label: "Starts at", value: time.value, onValueChange: (next) => { time.value = next; } }));
    click(button("Choose time"));
    click(all("[role=option]").find((o) => o.textContent === "05")!);
    expect(time.value).toBe("17:30");
    click(button("Cancel"));
    expect(time.value).toBe("15:30");
  });
  it("DateTimePicker is one field, with a calendar and lists", () => {
    const at = mutableStateOf<LocalDateTime | null>(null);
    show(() => DateTimePicker({ label: "Meeting", today, value: at.value, onValueChange: (next) => { at.value = next; } }));
    write($("input[type=text]"), "12/24/2026 3:30 PM");
    expect(at.value).toBe("2026-12-24T15:30");
    click(button("Choose date"));
    click($(`td[data-date="2026-12-28"]`));
    click(all("[role=option]").find((o) => o.textContent === "AM")!);
    expect(at.value).toBe("2026-12-28T03:30");
    click(button("OK"));
    expect($<HTMLInputElement>("input[type=text]").value).toBe("12/28/2026, 3:30 AM");
  });
  it("DateTimePicker asks for the date first on a phone, and then for the time", () => {
    onPhone();
    const at = mutableStateOf<LocalDateTime | null>("2026-12-24T15:30");
    show(() => DateTimePicker({ label: "Meeting", today, value: at.value, onValueChange: (next) => { at.value = next; } }));
    click(button("Choose date"));
    expect(all("[role=tab]").map((tab) => [nameOf(tab), tab.getAttribute("aria-selected")])).toEqual([["Date", "true"], ["Time", "false"]]);
    click($(`td[data-date="2026-12-28"]`));
    expect([all("[role=slider]").length, at.value]).toEqual([1, "2026-12-24T15:30"]);
    click(button("OK"));
    expect(at.value).toBe("2026-12-28T15:30");
  });
  it("DateRangePicker has two fields that open one calendar, and closes after the last day", () => {
    const range = mutableStateOf<DateRange>({ start: null, end: null });
    show(() => DateRangePicker({ label: "Stay", today, value: range.value, onValueChange: (next) => { range.value = next; }, startName: "from", endName: "to" }));
    expect([nameOf($("[role=group]")), ...all("label").map((label) => label.textContent)]).toEqual(["Stay", "Start", "End"]);
    write(all("input[type=text]")[0] as HTMLInputElement, "12/24/2026");
    expect(range.value).toEqual({ start: "2026-12-24", end: null });
    click(all("button").filter((b) => nameOf(b).startsWith("Choose date"))[1]);
    expect(all("[role=grid]").map(nameOf)).toEqual(["December 2026", "January 2027"]);
    click($(`td[data-date="2026-12-28"]`));
    expect([range.value, $("[aria-expanded=true]")]).toEqual([{ start: "2026-12-24", end: "2026-12-28" }, null]);
    expect($<HTMLInputElement>("input[name=to]").value).toBe("2026-12-28");
    // One that is later than the end begins anew.
    write(all("input[type=text]")[0] as HTMLInputElement, "12/30/2026");
    expect(range.value).toEqual({ start: "2026-12-30", end: null });
  });
  it("exported HTML has the field of the browser, for as long as there is no script", () => {
    expect(render(() => picker({ value: today, name: "day" })).html).toMatch(/<input[^>]*type="date"[^>]*name="day"|<input[^>]*name="day"[^>]*type="date"/);
    expect(render(() => DateTimePicker({ label: "Meeting", today, value: "2026-12-24T15:30" })).html).toContain('type="datetime-local"');
  });
});

describe("DataGrid", () => {
  const names = () => all("tbody [scope=row]").map((cell) => cell.textContent);
  const menuOf = (name: string) => { click(button(`${name} column menu`)); return all("[role=menuitem]").map((item) => item.textContent); };
  const choose = (name: string) => click(all("[role=menuitem]").find((item) => item.textContent === name)!);

  it("is a real table, also in exported HTML", () => {
    const { html } = render(() => grid({ selectable: true }));
    expect(html).toMatch(/<table[^>]*role="table"/);
    expect(html).toContain("Orders</caption>");
    expect([...html.matchAll(/scope="row"[^>]*><span>(\w+)/g)].map(([, name]) => name)).toEqual(["Budi", "Ana", "Citra"]);
  });
  it("sorts with its heads and from their menu", () => {
    show(() => grid());
    click($("thead [data-k-dt-sort]"));
    expect([names(), $("thead th").getAttribute("aria-sort")]).toEqual([["Ana", "Budi", "Citra"], "ascending"]);
    expect(menuOf("Name")).toEqual(["Sort by DESC", "Unsort", "Pin to left", "Pin to right", "Move left", "Move right", "Hide column"]);
    choose("Sort by DESC");
    expect(names()).toEqual(["Citra", "Budi", "Ana"]);
    menuOf("Name"); choose("Unsort");
    expect(names()).toEqual(["Budi", "Ana", "Citra"]);
  });
  it("searches, and closes the field again when it is left empty", () => {
    show(() => grid({ showToolbar: true }));
    click(button("Search"));
    const field = $<HTMLInputElement>("input[type=search]");
    write(field, "medan");
    expect(names()).toEqual(["Budi", "Citra"]);
    leave(field);
    expect($("input[type=search]")).not.toBeNull();
    write(field, "");
    leave(field);
    expect($("input[type=search]")).toBeNull();
  });
  it("filters from the toolbar, and from the menu of a column", () => {
    const state = new DataTableState();
    show(() => grid({ showToolbar: true, state }));
    expect(menuOf("Name")).toContain("Filter");
    choose("Filter");
    const [text, , minimum] = all("[role=dialog] input[type=text],[role=dialog] input:not([type])");
    write(text as HTMLInputElement, "a");
    expect(state.filters).toEqual({ name: "a" });
    write((minimum ?? all("[role=dialog] input[inputmode=decimal]")[0]) as HTMLInputElement, "100");
    expect(names()).toEqual(["Ana"]);
    click(button("Remove all"));
    expect(names()).toHaveLength(3);
  });
  it("hides columns, makes rows lower, and goes back to how it was", () => {
    const state = new DataTableState();
    show(() => grid({ showToolbar: true, state }));
    click(button("Columns"));
    click(all("[role=dialog] input[type=checkbox]")[1]);
    expect(all("thead th").map(nameOf)).toEqual(["Name", "Total"]);
    click(button("Compact"));
    expect($("[data-m-grid]").dataset.kDt).toBe("compact");
    click(button("Reset"));
    expect(all("thead th").map(nameOf)).toEqual(["Name", "City", "Total"]);
    // Views are kept by the state.
    const view = state.saveView("Mine");
    state.setHidden("name", true);
    state.showView(view);
    flushSync();
    expect([state.isShowing(view), all("thead th")]).toEqual([true, expect.objectContaining({ length: 3 })]);
  });
  it("chooses rows, says how many, and opens a bar where there is something to do with them", () => {
    show(() => grid({ selectable: true, pagination: { pageSizes: [2, 5] }, state: new DataTableState({ initialPageSize: 2 }) }));
    expect(all("tbody input").map(nameOf)).toEqual(["Select row Budi", "Select row Ana"]);
    click(all("tbody input")[0]);
    expect(all("[aria-live=polite]").at(-1)!.textContent).toBe("1 row selected");
    expect($("thead input").getAttribute("aria-checked") ?? ($("thead input") as HTMLInputElement).indeterminate).toBeTruthy();
    click(button("Go to next page"));
    expect([names(), all("p").at(-1)!.textContent]).toEqual([["Citra"], "3–3 of 3"]);
    disposeAll();
    const ship = vi.fn();
    show(() => grid({ selectable: true, selectionActions: ({ keys }) => ship([...keys]) }));
    click(all("tbody input")[1]);
    expect(ship).toHaveBeenLastCalledWith([2]);
    click(button("Clear"));
    expect(all("tbody input:checked")).toEqual([]);
  });
  it("has the size of its pages among the choices, whatever they are", () => {
    show(() => grid({ pagination: { pageSizes: [2, 5] } }));
    click(all("[data-m-grid] [role=combobox]").at(-1)!);
    expect(all("[role=option]").map((option) => option.textContent)).toEqual(["2", "5", "20"]);
  });
  it("groups rows with their sums, and opens what is known about one", () => {
    show(() => grid({ rowDetails: (r) => Typography(`About ${r.name}`), animationSpec: null }));
    menuOf("City"); choose("Group");
    expect(all("tr[data-k-group]").map((row) => row.textContent)).toEqual(["Jakarta(1)120", "Medan(2)39"]);
    click(button("Details of Ana"));
    expect($("[data-k-details]").textContent).toBe("About Ana");
  });
  it("says that there is nothing, that something is on its way, and that it failed", () => {
    vi.useFakeTimers();
    const onRetry = vi.fn();
    show(() => grid({ rows: [] }));
    expect($("tbody").textContent).toBe("No rows");
    show(() => grid({ rows: [], failed: "Gone", onRetry }));
    click(button("Try again"));
    expect(onRetry).toHaveBeenCalledOnce();
    show(() => grid({ loading: true }));
    expect(nameOf($("[role=progressbar]"))).toBe("Loading…");
    show(() => grid({ rows: [], loading: true, loadingRows: 2 }));
    vi.advanceTimersByTime(1000);
    flushSync();
    expect(all("tbody [data-m-skeleton]")).toHaveLength(6);
  });
  it("takes the words of the app, and links for pages of a server", () => {
    show(() => CompositionLocalProvider([LocalDataTableLabels.provides({ selectRow: (name) => `Pilih ${name}` })], () =>
      grid({ selectable: true, labels: { noRows: "Kosong" }, pagination: { page: 2, pageSize: 3, totalItems: 9, hrefFor: (page) => `/orders?page=${page}` } })));
    expect(nameOf(all("tbody input")[0])).toBe("Pilih Budi");
    expect(all("nav a").map((link) => link.getAttribute("href"))).toContain("/orders?page=3");
  });
  it("shows only the buttons that have something to do", () => {
    const tools = (p: Partial<DataGridProps<Row>>) => { show(() => grid({ showToolbar: true, disableColumnMenu: true, ...p })); return all("[data-m-grid]>div:first-child button").map(nameOf); };
    expect(tools({ exportFileName: "orders" })).toEqual(["Columns", "Filters", "Download as CSV", "Search…"]);
    expect(tools({ disableColumnSelector: true, disableQuickFilter: true, columns: columns.map((c) => ({ ...c, filter: undefined })) })).toEqual([]);
    expect(all("[data-k-column-menu]")).toEqual([]);
  });
  it("rows can have another height, and grow with their text", () => {
    expect(render(() => grid({ rowHeight: 80 })).css).toContain("--m-grid-row:80px");
    show(() => grid({ rowHeight: "auto", modifier: Modifier.margin(1) }));
    expect($("[data-m-grid]").hasAttribute("data-m-grid-wraps")).toBe(true);
  });
});
