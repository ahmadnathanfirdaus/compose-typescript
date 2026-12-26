import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BasicButton, BasicDataTable, BasicText, BasicTextField, DataTableState, Modifier, flushSync, mutableStateOf, renderComposable, renderToString,
  type BasicDataTableProps, type Composition, type DataColumn, type DataTableScope,
} from "../src/framework.ts";

interface Order { id: number; name: string; status: string; total: number }
const make = (count: number): Order[] => Array.from({ length: count }, (_, i) => ({ id: i, name: `Order ${i}`, status: ["Open", "Paid", "Sent"][(i * 5) % 3], total: (i * 37) % 100 }));
const columns: DataColumn<Order>[] = [
  { id: "name", header: "Name", value: (x) => x.name, pin: "start", width: 200 },
  { id: "status", header: "Status", value: (x) => x.status, groupable: true },
  { id: "total", header: "Total", value: (x) => x.total, align: "end", descendingFirst: true, footer: (rows) => rows.reduce((sum, x) => sum + x.total, 0) },
];
const labels = {
  loading: "Loading", selectRow: (r: string) => `Select ${r}`, selectPage: "Select page", selected: (n: number) => `${n} selected`, details: (r: string) => `Details of ${r}`,
  ascending: (c: string) => `${c} up`, descending: (c: string) => `${c} down`, columnMenu: (c: string) => `Options of ${c}`, moveToStart: "Left", moveToEnd: "Right",
  columnMoved: (c: string, n: number, of: number) => `${c} is ${n} of ${of}`, pinToStart: "Pin left", pinToEnd: "Pin right", unpin: "Unpin", hideColumn: "Hide", groupBy: "Group", ungroup: "Ungroup",
};

let app: Composition | undefined;
let box: HTMLElement;
beforeEach(() => {
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.useRealTimers();
  document.body.replaceChildren();
});
const props = (p: Partial<BasicDataTableProps<Order>> = {}): BasicDataTableProps<Order> => ({ caption: "Orders", columns, rows: make(4), rowKey: (x) => x.id, labels, ...p });
const show = (p: Partial<BasicDataTableProps<Order>> = {}) => { app = renderComposable(box, () => BasicDataTable(props(p))); };
const $ = <E extends HTMLElement = HTMLElement>(selector: string) => box.querySelector<E>(selector)!;
const all = (selector: string) => [...box.querySelectorAll<HTMLElement>(selector)];
const names = () => all("tbody th").map((el) => el.textContent);
const button = (name: string) => all("button,input").find((b) => (b.getAttribute("aria-label") ?? b.textContent) === name)!;
const click = (el: Element, init: MouseEventInit = {}) => {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
  flushSync();
};

describe("BasicDataTable", () => {
  it("is a real table with roles, names, and an order that is said, also in exported HTML", () => {
    box.innerHTML = renderToString(() => BasicDataTable(props())).html;
    expect(["role", "aria-rowcount"].map((name) => $("table").getAttribute(name))).toEqual(["table", "5"]);
    expect([$("caption").textContent, $("[role=region]").getAttribute("aria-label")]).toEqual(["Orders", "Orders"]);
    expect(all("thead th").map((th) => [th.getAttribute("role"), th.getAttribute("scope"), th.getAttribute("aria-sort")])).toEqual(Array(3).fill(["columnheader", "col", "none"]));
    expect(all("tbody tr").map((tr) => tr.getAttribute("aria-rowindex"))).toEqual(["2", "3", "4", "5"]);
    expect([$("tbody th").getAttribute("role"), $("tbody th").getAttribute("scope"), $("tbody td").getAttribute("data-label")]).toEqual(["rowheader", "row", "Status"]);
    expect($("tfoot td:last-child").textContent).toBe(String(0 + 37 + 74 + 11));
  });

  it("takes over exported HTML as it is", () => {
    const App = () => BasicDataTable(props({ selectable: true, rowDetails: () => {}, columnMenu: ({ label }) => BasicText(label), pagination: {} }));
    box.innerHTML = renderToString(App).html;
    const before = all("*");
    app = renderComposable(box, App);
    expect(all("*").every((el, i) => el === before[i])).toBe(true);
  });

  it("has no color of its own, apart from the one of the page behind cells that stay", () => {
    const { css } = renderToString(() => BasicDataTable(props({ selectable: true, rowDetails: () => {} })));
    expect(css.match(/#[\da-f]{3,8}\b|rgba?\(|oklch\(/g)).toBeNull();
    expect(css).toContain("background:Canvas");
  });

  it("sorts by a press on a head, and by several with Shift", () => {
    const state = new DataTableState();
    show({ state, headerContent: ({ name, sorted, position }) => { name(); BasicText(`${sorted ?? ""}${position ?? ""}`); } });
    click(button("Total"));
    expect([names()[0], $("thead th:last-child").getAttribute("aria-sort"), $("thead th:last-child").textContent]).toEqual(["Order 2", "descending", "Totaldescending"]);
    click(button("Status"), { shiftKey: true });
    expect(all("thead th").map((th) => th.textContent)).toEqual(["Name", "Statusascending2", "Totaldescending1"]);
    expect(state.sort).toEqual([{ column: "total", descending: true }, { column: "status", descending: false }]);
  });

  it("gives its tools everything they need, and follows what they do", () => {
    let table!: DataTableScope<Order>;
    show({
      rows: make(30), pagination: {}, state: new DataTableState({ initialPageSize: 10 }),
      toolbar: (scope) => {
        table = scope;
        BasicTextField({ label: "Search", value: scope.state.search, onValueChange: (text) => scope.state.setSearch(text) });
      },
      pages: ({ paging }) => BasicButton({ onClick: () => paging!.onPageChange!(paging!.page + 1) }, () => BasicText(`Page ${paging!.page} of ${Math.ceil(paging!.totalItems / paging!.pageSize)}`)),
    });
    click(button("Page 1 of 3"));
    expect([names()[0], names().length, table.rows.length, table.matching.length]).toEqual(["Order 10", 10, 10, 30]);
    const input = $<HTMLInputElement>("input");
    input.value = "order 2";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    flushSync();
    expect([table.totalItems, table.paging!.page, button("Page 1 of 2") !== undefined]).toEqual([15, 1, true]);
    table.columnChoices.find(({ column }) => column.id === "status")!.onShownChange(false);
    flushSync();
    expect([all("thead th").length, table.visibleColumns.map((c) => c.id)]).toEqual([2, ["name", "total"]]);
    expect([table.exportRows, table.sortChoices.map((c) => c.value)]).toEqual([null, ["name", "-name", "status", "-status", "-total", "total"]]);
  });

  it("selects rows, a range, and the page, with the checkboxes of the browser", () => {
    const state = new DataTableState();
    show({ selectable: true, state, selectionBar: ({ count, selectAll, totalItems }) => BasicText(`${count} of ${totalItems}${selectAll ? "" : ", all"}`), rowModifier: (_, { isSelected }) => Modifier.attrs({ "data-on": isSelected ? "" : undefined }) });
    click(button("Select Order 0"));
    expect([$<HTMLInputElement>("thead input").indeterminate, box.textContent!.includes("1 of 4")]).toEqual([true, true]);
    click(button("Select Order 2"), { shiftKey: true });
    expect([[...state.selection.keys], all("tr[data-on]").length]).toEqual([[0, 1, 2], 3]);
    click(button("Select page"));
    expect(box.textContent).toContain("4 of 4, all");
  });

  it("offers for a column only what is possible, and says where it went", () => {
    vi.useFakeTimers();
    const state = new DataTableState();
    show({
      state, columnMenu: ({ column, actions, buttonModifier }) => {
        BasicButton({ modifier: buttonModifier.attr("aria-haspopup", "menu"), onClick: () => {} }, () => BasicText(`Menu ${column.id}`));
        for (const { name, enabled, run } of actions) BasicButton({ enabled, onClick: run }, () => BasicText(`${column.id} ${name}`));
      },
    });
    const offered = (id: string) => all("thead button").filter((b) => b.textContent!.startsWith(`${id} `)).map((b) => `${b.textContent!.slice(id.length + 1)}${b.hasAttribute("disabled") ? " off" : ""}`);
    expect(offered("name")).toEqual(["moveToStart off", "moveToEnd off", "pinToEnd", "unpin", "hide"]);
    expect(offered("status")).toEqual(["moveToStart off", "moveToEnd", "pinToStart", "pinToEnd", "groupBy", "hide"]);
    click(button("status moveToEnd"));
    expect([state.order, all("thead th").map((th) => th.getAttribute("aria-label"))]).toEqual([["name", "total", "status"], ["Name", "Total", "Status"]]);
    expect(document.activeElement!.textContent).toBe("Menu status");
    vi.advanceTimersByTime(200);
    expect(document.body.textContent).toContain("Status is 3 of 3");
    click(button("status hide"));
    expect([all("thead th").length, document.activeElement!.textContent]).toEqual([2, "Menu name"]);
  });

  it("puts rows with the same value together below a button, with their sum", () => {
    const state = new DataTableState({ initialGroupBy: "status" });
    show({ state, rows: make(6), animationSpec: null });
    const heads = () => all("tr[data-k-group]");
    expect([heads().map((tr) => tr.textContent), $("table").getAttribute("aria-rowcount")]).toEqual([["Open (2)11", "Paid (2)159", "Sent (2)85"], "-1"]);
    click(heads()[1].querySelector("button")!);
    expect([heads()[1].querySelector("button")!.getAttribute("aria-expanded"), names().length]).toEqual(["false", 4]);
  });

  it("opens details below a row, and says so", () => {
    show({ rowDetails: (row) => BasicText(`More about ${row.name}`) });
    const opener = button("Details of Order 1");
    click(opener);
    expect([opener.getAttribute("aria-expanded"), document.getElementById(opener.getAttribute("aria-controls")!)!.textContent]).toEqual(["true", "More about Order 1"]);
  });

  it("shows placeholders, an error, and that there is nothing", () => {
    vi.useFakeTimers();
    const phase = mutableStateOf<"loading" | "failed" | "empty">("loading");
    app = renderComposable(box, () => BasicDataTable(props({
      rows: [], loading: phase.value === "loading", loadingRows: 3, failed: phase.value === "failed" ? "Broken" : null, empty: "Nothing yet",
      failure: (text) => BasicText(`${text}!`), placeholder: (row, column) => BasicText(`${row}${column}`),
    })));
    vi.advanceTimersByTime(400);
    flushSync();
    expect([all("tbody tr[aria-hidden]").length, $("tbody tr").textContent, $("[role=status]").textContent]).toEqual([3, "000102", "Loading"]);
    phase.value = "failed";
    flushSync();
    vi.advanceTimersByTime(600);
    flushSync();
    expect($("tbody").textContent).toBe("Broken!");
    phase.value = "empty";
    flushSync();
    expect([$("tbody").textContent, $("tbody td").getAttribute("colspan")]).toEqual(["Nothing yet", "3"]);
  });

  it("is a grid with one Tab stop when its cells have controls", () => {
    show({ navigation: "grid", columns: [...columns, { id: "x", header: "Actions", interactive: true, cell: (x) => { BasicButton({ onClick: () => {} }, () => BasicText(`Edit ${x.id}`)); } }] });
    const table = $("table");
    expect([table.getAttribute("role"), all("[tabindex='0']")]).toEqual(["grid", [table]]);
    table.focus();
    const press = (key: string) => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    press("ArrowDown");
    press("End");
    expect(document.activeElement!.textContent).toBe("Edit 0");
    press("ArrowDown");
    press("Home");
    expect(document.activeElement!.textContent).toBe("Order 1");
  });

  it("has a row for a notice, and no group while there are none yet", () => {
    const html = (more: object) => renderToString(() => BasicDataTable(props({ rows: [], ...more }))).html;
    expect(html({ empty: "Nothing yet" })).toMatch(/<tbody role="rowgroup"><tr role="row"><td [^>]*role="cell"/);
    expect(html({ loading: true, loadingRows: 1 })).toContain("<tbody></tbody>");
  });

  it("asks for the words of the parts that are used", () => {
    expect(() => renderToString(() => BasicDataTable(props({ labels: {} })))).not.toThrow();
    expect(() => renderToString(() => BasicDataTable(props({ labels: {}, selectable: true, rowDetails: () => {} })))).toThrow("BasicDataTable needs the labels selectRow, selectPage, details");
  });
});
