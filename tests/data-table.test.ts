import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Element, CompositionLocalProvider, flushSync, mutableStateOf, renderComposable, renderToString, DataTableState, LocalDataTableLabels, rememberDataTableState,
  type Composition, type DataColumn, type DataTableLabels,
} from "../src/framework.ts";
import { Button, DataTable, Table, Text, type DataTableProps } from "../src/ui/index.ts";
import { FakePage } from "../src/lazy/testing.ts";

interface Item { id: number; name: string; price: number; sold: boolean }
const make = (count: number): Item[] => Array.from({ length: count }, (_, i) => ({ id: i, name: `Item ${i}`, price: (i * 37) % 100, sold: i % 3 === 0 }));
const columns: DataColumn<Item>[] = [
  { id: "name", header: "Name", value: (x) => x.name, width: 200 },
  { id: "price", header: "Price", value: (x) => x.price, cell: (x) => `$${x.price}`, align: "end", searchable: false, filter: { type: "range" }, footer: (rows) => rows.reduce((sum, x) => sum + x.price, 0) },
  { id: "sold", header: "Sold", value: (x) => x.sold, cell: (x) => (x.sold ? "Yes" : "No"), filter: { type: "boolean" } },
];
const labels: DataTableLabels = {
  loading: "Loading", retry: "Retry", search: "Search", results: (n) => `${n} rows`, noMatches: "Nothing found", filters: "Filters", clearFilters: "Clear filters",
  minimum: "From", maximum: "To", any: "Any", yes: "Yes", no: "No", view: "View", columns: "Columns", density: "Density", comfortable: "Comfortable", compact: "Compact",
  export: "Download CSV", sortBy: "Sort by", ascending: (c) => `${c}, low to high`, descending: (c) => `${c}, high to low`, selectRow: (r) => `Select ${r}`,
  selectPage: "Select page", selectAll: (n) => `Select all ${n}`, selected: (n) => `${n} selected`, clearSelection: "Clear selection", copy: "Copy", copied: "Copied",
  details: (r) => `Details of ${r}`, resize: (c) => `Width of ${c}`,
};
const pageLabels = {
  navigation: "Pages", first: "First", previous: "Previous", next: "Next", last: "Last", page: (n: number) => `Page ${n}`, position: (n: number, of: number) => `Page ${n} of ${of}`,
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
  box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
};
const show = (props: Partial<DataTableProps<Item>> & { rows: readonly Item[] }) =>
  mount(() => DataTable({ caption: "Items", columns, rowKey: (x: Item) => x.id, labels, ...props }));
const firstCells = () => [...box.querySelectorAll("tbody th")].map((el) => el.textContent);
const button = (name: string) => [...box.querySelectorAll<HTMLElement>("button,input,[role=separator]")].find((b) => (b.getAttribute("aria-label") ?? b.textContent) === name)!;
const click = (el: Element, init: MouseEventInit = {}) => {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
  flushSync();
};
const type = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};

describe("DataTable", () => {
  it("names a column without its handle, because the name is read with every cell", () => {
    show({ rows: make(1) });
    const head = [...box.querySelectorAll("thead th")];
    expect(head.map((th) => th.getAttribute("aria-label"))).toEqual(["Name", "Price", "Sold"]);
    expect(button("Width of Name")).toBeTruthy();
  });

  it("is a real table with names, sorting, and totals", () => {
    show({ rows: make(4) });
    const table = box.querySelector("table")!;
    expect([table.getAttribute("role"), table.getAttribute("aria-rowcount"), table.querySelector("caption")!.textContent]).toEqual(["table", "5", "Items"]);
    expect([...table.querySelectorAll("thead th")].map((th) => th.getAttribute("aria-sort"))).toEqual(["none", "none", "none"]);
    expect([...table.querySelectorAll("tfoot td")].map((td) => td.textContent)).toEqual(["", String(0 + 37 + 74 + 11), ""]);
    expect(table.querySelector("tbody td")!.getAttribute("data-label")).toBe("Price");
    click(button("Price"));
    expect(firstCells()).toEqual(["Item 0", "Item 3", "Item 1", "Item 2"]);
    click(button("Price"));
    expect([firstCells()[0], table.querySelectorAll("thead th")[1].getAttribute("aria-sort")]).toEqual(["Item 2", "descending"]);
    click(button("Price"));
    expect(firstCells()[0]).toBe("Item 0");
    click(button("Sold"));
    click(button("Price"), { shiftKey: true });
    expect(firstCells()).toEqual(["Item 1", "Item 2", "Item 0", "Item 3"]);
  });

  it("searches, filters, and pages in the browser", () => {
    show({ rows: make(60), searchable: true, pagination: { labels: pageLabels } });
    expect(firstCells()).toHaveLength(20);
    click(button("Page 3"));
    expect(firstCells()[0]).toBe("Item 40");
    type(box.querySelector("input[type=search]")!, "item 5");
    expect(firstCells()).toEqual([5, 15, 25, 35, 45, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59].map((n) => `Item ${n}`));
    click(button("Filters"));
    const [from] = box.querySelectorAll<HTMLInputElement>("[role=group] input");
    type(from, "50.");
    expect(from.value).toBe("50.");
    expect(button("Filters (1)")).toBeTruthy();
    expect(firstCells().length).toBeLessThan(15);
    type(from, "1000");
    expect(box.querySelector("tbody")!.textContent).toBe("Nothing found");
    click(button("Clear filters"));
    expect(firstCells()).toHaveLength(15);
  });

  it("selects one, a range, a page, and all", () => {
    const seen = vi.fn();
    const state = new DataTableState({ initialPageSize: 10 });
    show({ rows: make(30), selectable: true, state, pagination: { labels: pageLabels }, selectionActions: (s) => { seen(s.keys.length, s.isAll); } });
    click(button("Select Item 2"));
    expect(box.textContent).toContain("1 selected");
    click(button("Select Item 5"), { shiftKey: true });
    expect([...state.selection.keys]).toEqual([2, 3, 4, 5]);
    expect(box.querySelectorAll("tr[data-k-selected]")).toHaveLength(4);
    expect((button("Select page") as HTMLInputElement).indeterminate).toBe(true);
    click(button("Select page"));
    expect(state.selection.keys.size).toBe(10);
    click(button("Select all 30"));
    expect([state.selection.keys.size, button("Select all 30")]).toEqual([30, undefined]);
    expect(seen).toHaveBeenLastCalledWith(30, false);
    click(button("Clear selection"));
    expect([state.hasSelection, box.querySelectorAll("tr[data-k-selected]").length]).toEqual([false, 0]);
  });

  it("choosing a row does not make the cells again", () => {
    const cell = vi.fn((x: Item) => x.name);
    show({ rows: make(10), selectable: true, columns: [{ id: "name", header: "Name", value: (x) => x.name, cell }] });
    cell.mockClear();
    click(button("Select Item 4"));
    expect([cell.mock.calls.length, box.querySelectorAll("tr[data-k-selected]").length]).toEqual([0, 1]);
  });

  it("leaves sorting, filters, and pages to a server", () => {
    vi.useFakeTimers();
    const [onSortChange, onQueryChange] = [vi.fn(), vi.fn()];
    const state = new DataTableState();
    show({
      rows: make(5).reverse(), searchable: true, selectable: true, state, onQueryChange,
      pagination: { page: 2, pageSize: 5, totalItems: 90, labels: pageLabels, sort: { column: "price", descending: true }, onSortChange, onPageChange: () => {} },
    });
    expect([firstCells()[0], box.querySelector("tbody tr")!.getAttribute("aria-rowindex")]).toEqual(["Item 4", "7"]);
    click(button("Name"));
    expect(onSortChange).toHaveBeenLastCalledWith({ column: "name", descending: false });
    click(button("Price"));
    expect(onSortChange).toHaveBeenLastCalledWith(null);
    type(box.querySelector("input[type=search]")!, "x");
    expect([firstCells().length, onQueryChange.mock.calls.length]).toEqual([5, 0]);
    vi.advanceTimersByTime(300);
    expect(onQueryChange).toHaveBeenLastCalledWith({ search: "x", filters: {}, sort: [{ column: "price", descending: true }] });
    click(button("Select Item 1"));
    click(button("Select all 90"));
    expect([state.selection.isAll, box.textContent!.includes("90 selected"), button("Copy")]).toEqual([true, true, undefined]);
    click(button("Select Item 1"));
    expect([state.selection.isAll, [...state.selection.keys].sort()]).toEqual([false, [0, 2, 3, 4]]);
  });

  it("opens details, hides columns, and changes widths, which this device remembers", () => {
    const App = () => {
      const state = rememberDataTableState({ storageKey: "items" });
      DataTable({ caption: "Items", columns, rows: make(3), rowKey: (x) => x.id, labels, state, hasViewMenu: true, rowDetails: (x) => { Text(`More about ${x.name}`); } });
    };
    mount(App);
    click(button("Details of Item 1"));
    const opened = button("Details of Item 1");
    expect([opened.getAttribute("aria-expanded"), document.getElementById(opened.getAttribute("aria-controls")!)!.textContent]).toEqual(["true", "More about Item 1"]);
    const handle = button("Width of Name");
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 200 } as DOMRect);
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    flushSync();
    expect(box.querySelectorAll("col")[1].getAttribute("style")).toContain("216px");
    click(button("View"));
    const checkbox = [...box.querySelectorAll("fieldset label")].find((l) => l.textContent === "Sold")!.querySelector("input")!;
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event("change", { bubbles: true }));
    flushSync();
    expect(box.querySelectorAll("thead th")).toHaveLength(3);
    app!.dispose();
    mount(App);
    expect([box.querySelectorAll("thead th").length, box.querySelectorAll("col")[1].getAttribute("style")]).toEqual([3, expect.stringContaining("216px")]);
  });

  it("shows loading, empty, and failed", () => {
    vi.useFakeTimers();
    const phase = mutableStateOf<"loading" | "empty" | "failed">("loading");
    const onRetry = vi.fn();
    mount(() => DataTable({
      caption: "Items", columns, rows: [], rowKey: (x: Item) => x.id, labels, loading: phase.value === "loading", empty: "No items yet",
      failed: phase.value === "failed" ? "Could not load" : null, onRetry,
    }));
    expect(box.querySelectorAll("tbody tr")).toHaveLength(0);
    vi.advanceTimersByTime(400);
    flushSync();
    expect(box.querySelectorAll("tbody tr[aria-hidden]")).toHaveLength(5);
    phase.value = "empty";
    flushSync();
    vi.advanceTimersByTime(600);
    flushSync();
    expect(box.querySelector("tbody")!.textContent).toBe("No items yet");
    phase.value = "failed";
    flushSync();
    expect(box.querySelector("tbody")!.textContent).toContain("Could not load");
    click(button("Retry"));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("downloads all rows that match, and copies the selected ones", async () => {
    const files: Blob[] = [];
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => { files.push(blob as Blob); return "blob:x"; });
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", Object.create(navigator, { clipboard: { value: { writeText } } }));
    const saved = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    show({ rows: make(25), selectable: true, exportFileName: "items", pagination: { labels: pageLabels } });
    click(button("Download CSV"));
    expect(saved).toHaveBeenCalledOnce();
    expect((await files[0].text()).trim().split("\r\n")).toHaveLength(26);
    click(button("Select Item 3"));
    click(button("Copy"));
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledWith("Name\tPrice\tSold\nItem 3\t11\ttrue");
  });

  it("says which words are missing, and takes them from the app", () => {
    expect(() => renderToString(() => DataTable({ caption: "x", columns, rows: [], rowKey: (x: Item) => x.id, labels: { loading: "l" } }))).toThrow("noMatches, results, filters");
    const { html } = renderToString(() => CompositionLocalProvider([LocalDataTableLabels.provides(labels)], () =>
      DataTable({ caption: "Things", columns, rows: make(2), rowKey: (x: Item) => x.id })));
    expect(html).toContain("Item 1");
  });

  it("takes over exported HTML as it is", () => {
    const App = () => DataTable({ caption: "x", columns, rows: make(3), rowKey: (x: Item) => x.id, labels, selectable: true, searchable: true, hasViewMenu: true });
    const { html } = renderToString(App);
    box = document.createElement("div");
    box.innerHTML = html;
    document.body.append(box);
    const row = box.querySelector("tbody tr");
    app = renderComposable(box, App);
    expect(box.querySelector("tbody tr")).toBe(row);
  });
});

describe("as a grid", () => {
  const press = (key: string, init: KeyboardEventInit = {}) =>
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
  const here = () => document.activeElement!.textContent;

  it("is one Tab stop, with arrow keys between cells and Enter into them", () => {
    show({
      rows: make(5),
      columns: [...columns, { id: "actions", header: "Actions", interactive: true, cell: (x) => { Button({ onClick: () => {} }, () => Text(`Edit ${x.id}`)); Button({ onClick: () => {} }, () => Text(`Delete ${x.id}`)); } }],
    });
    const table = box.querySelector("table")!;
    expect([table.getAttribute("role"), table.tabIndex]).toEqual(["grid", 0]);
    expect([...table.querySelectorAll<HTMLElement>("button")].every((b) => b.tabIndex === -1)).toBe(true);
    table.focus();
    expect(document.activeElement!.closest("th")!.textContent).toBe("Name");
    const width = () => box.querySelector("col")!.getAttribute("style");
    const before = width();
    press("ArrowRight", { shiftKey: true });
    flushSync();
    expect([width() === before, here()]).toEqual([false, "Name"]);
    press("ArrowDown");
    expect([here(), table.tabIndex]).toEqual(["Item 0", -1]);
    press("End");
    expect(document.activeElement!.tagName).toBe("TD");
    press("Enter");
    expect(here()).toBe("Edit 0");
    press("ArrowRight");
    expect(here()).toBe("Delete 0");
    press("Escape");
    press("End", { ctrlKey: true });
    press("Home");
    expect(here()).toBe("Item 4");
    (document.activeElement as HTMLElement).blur();
    expect(table.tabIndex).toBe(0);
    table.focus();
    expect(here()).toBe("Item 4");
  });
});

describe("thousands of rows", () => {
  it("keeps the ones near the screen, with room for the others, and finds the last with the keyboard", () => {
    const page = new FakePage();
    const spacers = () => [...page.box.querySelectorAll<HTMLElement>("tr[data-k-spacer]")];
    const rowHeight = (el: HTMLElement) => (el.dataset.kSpacer !== undefined ? parseFloat(el.style.height) || 0 : 50);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const body = page.box.querySelector("tbody")!;
      const rows = [...body.children] as HTMLElement[];
      const total = rows.reduce((sum, el) => sum + rowHeight(el), 0);
      const top = this.parentElement === body ? rows.slice(0, rows.indexOf(this)).reduce((sum, el) => sum + rowHeight(el), 0) : 0;
      const height = this.parentElement === body ? rowHeight(this) : total;
      return { top: top - at, bottom: top + height - at, height, left: 0, right: 100, width: 100 } as DOMRect;
    });
    let at = 0;
    Object.defineProperty(window, "scrollY", { configurable: true, get: () => at });
    vi.stubGlobal("scrollBy", (o: ScrollToOptions) => { at = Math.max(0, at + o.top!); });
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(50);
    page.app = renderComposable(page.box, () => DataTable({ caption: "Items", columns, rows: make(5000), rowKey: (x: Item) => x.id, labels, navigation: "grid" }));
    box = page.box;
    expect(firstCells().length).toBeLessThan(60);
    expect(spacers().map((el) => el.style.height)).toEqual([`${(5000 - firstCells().length) * 50}px`]);
    expect(page.box.querySelector("table")!.getAttribute("aria-rowcount")).toBe("5001");
    at = 100_000;
    document.dispatchEvent(new Event("scroll"));
    flushSync();
    expect(firstCells()).toContain("Item 2000");
    expect([spacers().length, spacers().reduce((sum, el) => sum + rowHeight(el), 0) + firstCells().length * 50]).toEqual([2, 250_000]);
    box.querySelector("table")!.focus();
    document.activeElement!.closest("th")!.dispatchEvent(new KeyboardEvent("keydown", { key: "End", ctrlKey: true, bubbles: true, cancelable: true }));
    expect(document.activeElement!.closest("tr")!.querySelector("th")!.textContent).toBe("Item 4999");
    page.close();
  });
});

it("Table shows header content and aligns cells", () => {
  const { html, css } = renderToString(() => Table({
    caption: "x", rows: [1], rowKey: (n) => n, verticalAlign: "middle",
    columns: [{ header: "A", headerContent: () => Element("b", { text: "Rich" }), cell: (n) => n, align: "center" }],
  }));
  expect([html.includes("<b>Rich</b>"), css.includes("vertical-align:middle"), css.includes("text-align:center")]).toEqual([true, true, true]);
});
