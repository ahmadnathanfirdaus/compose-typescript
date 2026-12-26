import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  flushSync, mutableStateOf, renderComposable, renderToString, DataTableState, type Composition, type DataColumn, type DataTableLabels, type DataTableView,
} from "../src/framework.ts";
import { DataTable, Text, type DataTableProps } from "../src/ui/index.ts";
import { arrangeColumns, movedNextTo } from "../src/basic/data-table/column-order.ts";
import { FakePage } from "../src/lazy/testing.ts";

interface Order { id: number; name: string; status: string; total: number }
const ROWS: Order[] = [
  { id: 1, name: "Ada", status: "Open", total: 5 }, { id: 2, name: "Ben", status: "Sent", total: 7 }, { id: 3, name: "Cleo", status: "Open", total: 1 }, { id: 4, name: "Dan", status: "Sent", total: 2 },
];
const columns: DataColumn<Order>[] = [
  { id: "name", header: "Name", value: (x) => x.name },
  { id: "status", header: "Status", value: (x) => x.status, groupable: true, filter: { type: "choice", options: [{ value: "Open", label: "Open" }, { value: "Sent", label: "Sent" }] } },
  { id: "total", header: "Total", value: (x) => x.total, align: "end", filter: { type: "range" }, footer: (rows) => rows.reduce((sum, x) => sum + x.total, 0) },
];
const labels: Partial<DataTableLabels> = {
  loading: "Loading", results: String, noMatches: "None", filters: "Filters", clearFilters: "Clear", minimum: "From", maximum: "To", sortBy: "Sort by", ascending: (c) => `${c} up`, descending: (c) => `${c} down`,
  selectRow: (r) => `Select ${r}`, selectPage: "Select page", selectAll: (n) => `All ${n}`, selected: (n) => `${n} selected`, clearSelection: "Clear selection", copy: "Copy", copied: "Copied",
  resize: (c) => `Width of ${c}`, columnMenu: (c) => `Options of ${c}`, moveToStart: "Move left", moveToEnd: "Move right", columnMoved: (c, n, of) => `${c} is column ${n} of ${of}`,
  pinToStart: "Pin left", pinToEnd: "Pin right", unpin: "Unpin", hideColumn: "Hide", groupBy: "Group", ungroup: "Ungroup",
};

let app: Composition | undefined;
let box: HTMLElement;
beforeEach(() => localStorage.clear());
afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});
const mount = (content: () => void) => {
  app?.dispose();
  box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
};
const show = (props: Partial<DataTableProps<Order>> = {}) => mount(() => DataTable({ caption: "Orders", columns, rows: ROWS, rowKey: (x: Order) => x.id, labels, hasColumnMenu: true, ...props }));
const heads = () => [...box.querySelectorAll("thead th")].map((th) => th.getAttribute("aria-label"));
const names = () => [...box.querySelectorAll("tbody [scope=row]")].map((th) => th.textContent);
const named = (name: string) => [...document.querySelectorAll<HTMLElement>("button,input,[role^=menuitem]")].find((el) => (el.getAttribute("aria-label") ?? el.textContent) === name)!;
const click = (el: HTMLElement) => {
  el.click();
  flushSync();
};
const choose = (column: string, item: string) => {
  const button = named(`Options of ${column}`);
  button.focus();
  click(button);
  if (!named(item)) throw new Error(document.body.innerHTML);
  click(named(item));
};

describe("the order of columns", () => {
  it("is what people gave, with new columns where the app has them", () => {
    const make = (...ids: string[]) => ids.map((id): DataColumn<Order> => ({ id, header: id }));
    const ids = (order: string[], ...from: string[]) => arrangeColumns(make(...from), order, {}).map((c) => c.id).join("");
    expect([ids(["c", "a", "b"], "a", "b", "c"), ids(["c", "a"], "a", "b", "c"), ids(["c", "gone", "a"], "new", "a", "c"), ids(["gone"], "a", "b")]).toEqual(["cab", "cab", "newca", "ab"]);
    const same = make("a", "b");
    expect(arrangeColumns(same, [], { a: null })).toBe(same);
    expect(arrangeColumns(same, [], { a: "end" })[0].pin).toBe("end");
    expect([movedNextTo(["a", "b", "c"], "a", "c", "after"), movedNextTo(["a", "b", "c"], "c", "a", "before")]).toEqual([["b", "c", "a"], ["c", "a", "b"]]);
  });

  it("changes from the menu, which keeps the focus and says what happened", () => {
    vi.useFakeTimers();
    show({ selectable: true });
    choose("Name", "Move right");
    expect([heads(), document.activeElement!.getAttribute("aria-label")]).toEqual([[null, "Status", "Name", "Total"], "Options of Name"]);
    vi.advanceTimersByTime(60);
    expect(document.querySelector("body>[role=status]")!.textContent).toBe("Name is column 2 of 3");
    // The name still names the rows, wherever it is.
    expect([names(), [...box.querySelectorAll("tbody tr:first-child>*")].map((x) => x.tagName)]).toEqual([["Ada", "Ben", "Cleo", "Dan"], ["TD", "TD", "TH", "TD"]]);
    expect(named("Select Ada")).toBeTruthy();
    click(named("Options of Status"));
    expect(named("Move left").hasAttribute("disabled")).toBe(true);
  });

  it("pins, unpins, and hides columns", () => {
    const state = new DataTableState();
    show({ state });
    choose("Total", "Pin left");
    expect([heads(), box.querySelector("thead th")!.getAttribute("data-k-pin")]).toEqual([["Total", "Name", "Status"], "start"]);
    choose("Name", "Pin right");
    expect(heads()).toEqual(["Total", "Status", "Name"]);
    choose("Total", "Unpin");
    expect([heads(), state.pins]).toEqual([["Status", "Total", "Name"], { total: null, name: "end" }]);
    choose("Status", "Hide");
    expect([heads(), document.activeElement!.getAttribute("aria-label")]).toEqual([["Total", "Name"], "Options of Total"]);
  });

  it("changes by dragging a head, but not into the pinned ones, and a drag does not sort", async () => {
    const state = new DataTableState();
    show({ state, columns: [{ ...columns[0], pin: "start" }, columns[1], columns[2], { id: "fixed", header: "Fixed", movable: false, value: (x) => x.id }] });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const at = this.tagName === "TH" ? [...this.parentElement!.children].indexOf(this) : 0;
      const left = at * 100 + (parseFloat(this.style.translate) || 0);
      return { left, right: left + 100, width: 100, top: 0, bottom: 40, height: 40 } as DOMRect;
    });
    const drag = (from: number, to: number, end = "pointerup") => {
      const head = box.querySelectorAll("thead th")[Math.floor(from / 100)];
      const fire = (type: string, x: number, target: EventTarget = window) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, pointerId: 1, isPrimary: true, button: 0, pointerType: "mouse" }));
      fire("pointerdown", from, head.querySelector("button")!);
      fire("pointermove", (from + to) / 2);
      fire("pointermove", to);
      const marked = box.querySelector("[data-k-drop]");
      const seen = [marked?.getAttribute("aria-label") ?? null, marked?.getAttribute("data-k-drop") ?? null, head.hasAttribute("data-k-moving")];
      if (end === "Escape") window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
      else fire(end, to);
      flushSync();
      return seen;
    };
    expect(drag(150, 280)).toEqual(["Total", "after", true]);
    expect([heads(), state.sort]).toEqual([["Name", "Total", "Status", "Fixed"], []]);
    // Towards the pinned column it goes to the first place among its own.
    expect(drag(250, 20)).toEqual(["Total", "before", true]);
    expect(heads()).toEqual(["Name", "Status", "Total", "Fixed"]);
    expect(drag(150, 280, "Escape")).toEqual(["Total", "after", true]);
    expect([heads(), box.querySelector("[data-k-moving],[data-k-drop]"), box.querySelectorAll<HTMLElement>("thead th")[1].style.translate]).toEqual([["Name", "Status", "Total", "Fixed"], null, ""]);
    // One that cannot be moved, and one that would stay where it is.
    expect(drag(350, 120)).toEqual([null, null, false]);
    expect(drag(150, 210)).toEqual([null, null, true]);
    // The click after a drag is swallowed for a moment.
    await new Promise((resolve) => setTimeout(resolve, 60));
  });

  it("stays on this device", () => {
    const state = () => {
      const made = new DataTableState({ storageKey: "orders" });
      made.loadSetup();
      return made;
    };
    show({ state: state() });
    choose("Total", "Move left");
    choose("Status", "Pin left");
    show({ state: state() });
    expect(heads()).toEqual(["Status", "Name", "Total"]);
  });

  it("asks for the words it needs, and is not there without being asked for", () => {
    expect(() => renderToString(() => DataTable({ caption: "x", columns, rows: ROWS, rowKey: (x: Order) => x.id, hasColumnMenu: true, labels: { ...labels, unpin: undefined, moveToEnd: undefined } }))).toThrow("moveToEnd, unpin");
    show({ hasColumnMenu: false });
    expect(box.querySelector("[data-k-column],[data-k-column-menu]")).toBeNull();
  });
});

describe("a saved view", () => {
  const arranged = () => {
    const state = new DataTableState();
    show({ state });
    state.setSort([{ column: "total", descending: true }]);
    state.setFilter("status", ["Open"]);
    state.setWidth("name", 240);
    state.setHidden("status", true);
    state.setOrder(["total", "name", "status"]);
    state.setDensity("compact");
    flushSync();
    return state;
  };

  it("is plain JSON that brings everything back", () => {
    const state = arranged();
    const view = JSON.parse(JSON.stringify(state.saveView("Open ones"))) as DataTableView;
    expect(view).toEqual({
      name: "Open ones", search: "", filters: { status: ["Open"] }, sort: [{ column: "total", descending: true }], groupBy: null, order: ["total", "name", "status"],
      pins: { name: null, status: null, total: null }, hidden: { name: false, status: true, total: false }, widths: { name: 240 }, density: "compact",
    });
    const other = new DataTableState();
    show({ state: other });
    expect(other.isShowing(view)).toBe(false);
    other.showView(view);
    flushSync();
    expect([heads(), names(), other.isShowing(view)]).toEqual([["Total", "Name"], ["Ada", "Cleo"], true]);
    other.setWidth("total", 99);
    expect(other.isShowing(view)).toBe(false);
    show({ state: new DataTableState({ initialView: view }) });
    expect([heads(), names()]).toEqual([["Total", "Name"], ["Ada", "Cleo"]]);
  });

  it("leaves alone what it does not say", () => {
    const state = arranged();
    state.showView({ filters: {} });
    flushSync();
    expect([heads(), names(), state.isShowing({ filters: {} })]).toEqual([["Total", "Name"], ["Ben", "Ada", "Dan", "Cleo"], true]);
  });

  it("survives columns that were renamed, removed, or added since", () => {
    const view = arranged().saveView();
    const now: DataColumn<Order>[] = [
      { id: "customer", header: "Customer", formerIds: ["client", "name"], value: (x) => x.name },
      { id: "status", header: "Status", value: (x) => x.status, filter: { type: "choice", options: [{ value: "Sent", label: "Sent" }] } },
      { id: "note", header: "Note", value: () => "-" },
    ];
    const state = new DataTableState({ initialView: view });
    show({ state, columns: now });
    expect([heads(), names(), state.widths, state.sort, state.filters]).toEqual([["Customer", "Note"], ["Ada", "Ben", "Cleo", "Dan"], { customer: 240 }, [], {}]);
    expect(state.isShowing(view)).toBe(true);
    state.showView({ hidden: { client: true, status: true, note: true } });
    flushSync();
    expect(heads()).toEqual(["Customer", "Status", "Note"]);
  });

  it("does not trust what is in it", () => {
    const state = arranged();
    state.showView({ sort: "x", filters: { total: "many", status: "Open", name: "a" }, order: [4, "total", "total"], pins: { name: "middle" }, widths: { name: "wide", total: -4 }, density: "huge", hidden: null } as never);
    flushSync();
    expect([heads(), state.filters, state.widths, state.density, state.sort.length]).toEqual([["Name", "Total"], {}, {}, "compact", 1]);
    state.showView(null as never);
    flushSync();
    expect(heads()).toEqual(["Name", "Total"]);
  });

  it("finds settings of this device under the new name of a column", () => {
    localStorage.setItem("compose-typescript:table:orders", JSON.stringify({ widths: { name: 222 }, hidden: { total: true }, density: "compact" }));
    const state = new DataTableState({ storageKey: "orders" });
    show({ state, columns: [{ ...columns[0], id: "customer", formerIds: ["name"] }, columns[1], columns[2]] });
    state.loadSetup();
    flushSync();
    expect([state.widths, heads()]).toEqual([{ customer: 222 }, ["Name", "Status"]]);
  });

  it("asks a server for its order and filters", () => {
    vi.useFakeTimers();
    const [onSortChange, onQueryChange] = [vi.fn(), vi.fn()];
    const sort = mutableStateOf<{ column: string; descending: boolean } | null>(null);
    const state = new DataTableState({ initialView: { sort: [{ column: "total", descending: true }], filters: { status: ["Sent"] } } });
    mount(() => DataTable({
      caption: "Orders", columns, rows: ROWS, rowKey: (x: Order) => x.id, labels, state, onQueryChange,
      pagination: { page: 1, pageSize: 4, totalItems: 9, onPageChange: () => {}, labels: { navigation: "", first: "", previous: "", next: "", last: "", page: String, position: String }, sort: sort.value, onSortChange: (next) => { onSortChange(next); sort.value = next; } },
    }));
    flushSync();
    expect([onSortChange.mock.calls, onQueryChange.mock.lastCall]).toEqual([[[{ column: "total", descending: true }]], [{ search: "", filters: { status: ["Sent"] }, sort: [{ column: "total", descending: true }] }]]);
    expect(state.saveView().sort).toEqual([{ column: "total", descending: true }]);
    state.showView({ sort: [] });
    expect(onSortChange).toHaveBeenLastCalledWith(null);
  });

  it("can be shown by something next to the table, also before the table is there", () => {
    const state = new DataTableState();
    mount(() => {
      Text(`shown: ${state.isShowing({ hidden: { status: true } })}`);
      DataTable({ caption: "Orders", columns, rows: ROWS, rowKey: (x: Order) => x.id, labels, state });
    });
    flushSync();
    expect(box.textContent).toContain("shown: false");
    state.setHidden("status", true);
    flushSync();
    expect(box.textContent).toContain("shown: true");
  });
});

describe("rows in groups", () => {
  const group = () => [...box.querySelectorAll("tr[data-k-group]")].map((tr) => [...tr.children].map((x) => x.textContent));

  it("have a head with their number and sums, and can be folded away", async () => {
    const state = new DataTableState();
    show({ state, selectable: true });
    choose("Status", "Group");
    expect([group(), names()]).toEqual([[["Open(2)", "6"], ["Sent(2)", "9"]], ["Ada", "Cleo", "Ben", "Dan"]]);
    expect([...box.querySelector("tr[data-k-group]")!.children].map((x) => (x as HTMLTableCellElement).colSpan)).toEqual([3, 1]);
    click(named("Open(2)"));
    expect([named("Open(2)").getAttribute("aria-expanded"), group().length]).toEqual(["false", 2]);
    // They fade out first.
    await vi.waitFor(() => { flushSync(); expect(names()).toEqual(["Ben", "Dan"]); });
    // Folded away, but still on this page.
    click(named("Select page"));
    expect(state.selection.keys.size).toBe(4);
    click(named("Total"));
    expect(names()).toEqual(["Dan", "Ben"]);
    state.setFilter("total", { min: 2 });
    flushSync();
    expect(group()).toEqual([["Open(1)", "5"], ["Sent(2)", "9"]]);
    choose("Status", "Ungroup");
    expect([group(), names()]).toEqual([[], ["Dan", "Ada", "Ben"]]);
  });

  it("begin again on the next page, and are walked through with the arrow keys", () => {
    const state = new DataTableState({ initialGroupBy: "status", initialPageSize: 3 });
    show({ state, navigation: "grid", pagination: { labels: { navigation: "", first: "", previous: "", next: "", last: "", page: String, position: String } } });
    expect([group().length, names()]).toEqual([2, ["Ada", "Cleo", "Ben"]]);
    const press = (key: string) => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    box.querySelector("table")!.focus();
    press("ArrowDown");
    expect(document.activeElement!.textContent).toBe("Open(2)");
    press("ArrowDown");
    press("ArrowRight");
    expect(document.activeElement!.textContent).toBe("Open");
    state.setPage(2);
    flushSync();
    expect([group(), names()]).toEqual([[["Sent(2)", "9"]], ["Dan"]]);
  });

  it("work with thousands of rows, of which only some are on the page", () => {
    const page = new FakePage();
    const many = Array.from({ length: 3000 }, (_, i): Order => ({ id: i, name: `N${i}`, status: i % 2 ? "Open" : "Sent", total: 1 }));
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(50);
    page.app = renderComposable(page.box, () => DataTable({ caption: "Orders", columns, rows: many, rowKey: (x: Order) => x.id, labels, state: new DataTableState({ initialGroupBy: "status" }) }));
    box = page.box;
    flushSync();
    expect([group()[0], box.querySelectorAll("tbody tr").length < 150]).toEqual([["Open(1500)", "1500"], true]);
    page.close();
  });
});

it("is the same in exported HTML and in the browser", () => {
  const App = () => DataTable({
    caption: "Orders", columns, rows: ROWS, rowKey: (x: Order) => x.id, labels, hasColumnMenu: true,
    state: new DataTableState({ initialView: { order: ["total", "name"], pins: { name: "end" }, groupBy: "status" } }),
  });
  const { html } = renderToString(App);
  box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  const before = box.innerHTML;
  const row = box.querySelector("tbody tr");
  app = renderComposable(box, App);
  expect(box.querySelector("tbody tr")).toBe(row);
  expect(box.querySelectorAll("tbody tr").length).toBe(before.split("<tr").length - 2 - 1);
});
