import { describe, expect, it, vi } from "vitest";
import { BasicTable, Element, Modifier, flushSync, mutableStateOf, type BasicTableProps, type TableSort } from "../src/framework.ts";
import { Table } from "../src/ui/index.ts";
import { $, all, button, click, focused, press, show, useScreen } from "./basic-overlay-behavior.ts";

interface Person { id: number; name: string; age: number }
const PEOPLE: Person[] = [{ id: 1, name: "Ann", age: 41 }, { id: 2, name: "Ben", age: 29 }, { id: 3, name: "Cleo", age: 35 }];
const columns = [{ header: "Name", cell: (p: Person) => p.name }, { header: "Age", cell: (p: Person) => p.age }];
const base = { caption: "People", columns, rows: PEOPLE, rowKey: (p: Person) => p.id };

for (const [name, AnyTable] of Object.entries({ Table, BasicTable })) {
  describe(`${name} as a table`, () => {
    useScreen();
    it("has a name, headers for columns and rows, and one row per entry", () => {
      show(() => AnyTable(base));
      expect([$("caption").textContent, all("thead th").map((h) => [h.textContent, h.getAttribute("scope")])]).toEqual(["People", [["Name", "col"], ["Age", "col"]]]);
      expect(all("tbody th").map((h) => [h.textContent, h.getAttribute("scope")])).toEqual([["Ann", "row"], ["Ben", "row"], ["Cleo", "row"]]);
      expect(all("tbody td").map((c) => c.textContent)).toEqual(["41", "29", "35"]);
    });
    it("draws richer cells, and what there is when there are no rows", () => {
      const rows = mutableStateOf(PEOPLE);
      show(() => AnyTable({ ...base, rows: rows.value, empty: "Nobody yet", columns: [...columns, { header: "More", cell: () => { Element("button", { text: "Open" }); } }] }));
      expect(all("tbody button").length).toBe(3);
      rows.value = [];
      flushSync();
      expect([$("tbody").textContent, $("tbody td").getAttribute("colspan")]).toEqual(["Nobody yet", "3"]);
    });
  });
}

describe("BasicTable", () => {
  useScreen();
  const setup = (props: Partial<BasicTableProps<Person>> = {}) => show(() => BasicTable({ ...base, ...props }));

  it("asks for another order from its headers, and says which one it has", () => {
    const [sort, seen] = [mutableStateOf<TableSort | null>(null), vi.fn()];
    show(() => BasicTable({
      ...base, sort: sort.value, onSortChange: (next) => { seen(next); sort.value = next; },
      columns: [{ ...columns[0], sortable: true }, { ...columns[1], sortable: true, id: "age", descendingFirst: true }, { header: "Note", cell: () => "–" }],
    }));
    const states = () => all("thead th").map((h) => h.getAttribute("aria-sort"));
    expect(states()).toEqual(["none", "none", null]);
    for (const name of ["Name", "Name", "Age"]) click(button(name));
    expect(seen.mock.calls.map(([s]) => s)).toEqual([{ column: "Name", descending: false }, { column: "Name", descending: true }, { column: "age", descending: true }]);
    expect([states(), all("thead button").length]).toEqual([["none", "descending", null], 2]);
  });

  it("gives the state to a header that draws itself", () => {
    setup({
      sort: { column: "Name", descending: false }, onSortChange: () => {},
      columns: [{ ...columns[0], sortable: true, headerContent: ({ sorted }) => Element("b", { text: `Name ${sorted}` }) }],
    });
    expect($("thead button b").textContent).toBe("Name ascending");
  });

  it("has widths, a footer, and a header that stays", () => {
    setup({ columns: [{ ...columns[0], width: 120, footer: "Total" }, { ...columns[1], footer: () => Element("b", { text: "105" }) }], stickyHeader: 56, modifier: Modifier.testTag("table") });
    expect([all("col").map((c) => c.style.width), $("tfoot").textContent, $("table").dataset.testid]).toEqual([["120px", ""], "Total105", "table"]);
  });

  it("marks the chosen row, and stays a plain table", () => {
    setup({ isSelected: (p) => p.id === 2, rowModifier: (_, { isSelected }) => Modifier.testTag(isSelected ? "chosen" : "other") });
    expect(all("tbody tr").map((r) => [r.getAttribute("aria-current"), r.dataset.testid, r.hasAttribute("tabindex")])).toEqual([[null, "other", false], ["true", "chosen", false], [null, "other", false]]);
    expect($("table").hasAttribute("role")).toBe(false);
  });

  it("chooses rows with a click or the keyboard, with one stop for Tab", () => {
    const [id, open] = [mutableStateOf<number | null>(2), vi.fn()];
    show(() => BasicTable({
      ...base, isSelected: (p) => p.id === id.value, onRowClick: (p) => { id.value = p.id; },
      columns: [...columns, { header: "More", cell: () => { Element("button", { text: "Open", on: { click: open } }); } }],
    }));
    const rows = () => all("tbody tr");
    const state = () => rows().map((r) => [r.getAttribute("aria-selected"), r.tabIndex]);
    expect([$("table").getAttribute("role"), state()]).toEqual(["grid", [["false", -1], ["true", 0], ["false", -1]]]);
    rows()[1].focus();
    expect(press(rows()[1], "ArrowDown").defaultPrevented).toBe(true);
    expect([focused(), state()]).toEqual(["Cleo35Open", [["false", -1], ["true", -1], ["false", 0]]]);
    press(rows()[2], "ArrowDown");
    expect(focused()).toBe("Cleo35Open");
    press(rows()[2], "Enter");
    expect(id.value).toBe(3);
    press(rows()[2], "Home");
    press(rows()[0], " ");
    expect(id.value).toBe(1);
    click(all("tbody button")[1]);
    press(all("tbody button")[1], "Enter");
    expect([open.mock.calls.length, id.value]).toEqual([1, 1]);
    click(all("tbody td")[1].closest("tr")!);
    expect(id.value).toBe(1);
    click(rows()[1]);
    expect(id.value).toBe(2);
  });
});

for (const [name, AnyTable] of Object.entries({ Table, BasicTable })) {
  describe(`${name} sorted by its heads`, () => {
    useScreen();
    const names = () => all("tbody th").map((h) => h.textContent);
    const states = () => all("thead th").map((h) => h.getAttribute("aria-sort"));
    const sorting = [{ header: "Name", sortBy: (p: Person) => p.name, cell: (p: Person) => p.name }, { header: "Age", id: "age", descendingFirst: true, sortBy: (p: Person) => p.age, cell: (p: Person) => p.age }, columns[1]];

    it("sorts by itself, with a button in every head that can", () => {
      show(() => AnyTable({ ...base, columns: sorting, initialSort: { column: "Name", descending: true } }));
      expect([names(), states(), all("thead button").length]).toEqual([["Cleo", "Ben", "Ann"], ["descending", "none", null], 2]);
      click(button("Age"));
      expect([names(), states()]).toEqual([["Ann", "Cleo", "Ben"], ["none", "descending", null]]);
      click(button("Age"));
      expect([names(), states()]).toEqual([["Ben", "Cleo", "Ann"], ["none", "ascending", null]]);
    });
    it("tells about the order, and follows the one it is given", () => {
      const [sort, seen] = [mutableStateOf<TableSort | null>(null), vi.fn()];
      show(() => AnyTable({ ...base, columns: sorting, sort: sort.value, onSortChange: seen }));
      click(button("Name"));
      expect([seen.mock.calls, names()]).toEqual([[[{ column: "Name", descending: false }]], ["Ann", "Ben", "Cleo"]]);
      sort.value = { column: "age", descending: false };
      flushSync();
      expect([names(), states()]).toEqual([["Ben", "Cleo", "Ann"], ["none", "ascending", null]]);
    });
    it("only asks when a column is sorted by somebody else", () => {
      const seen = vi.fn();
      show(() => AnyTable({ ...base, columns: [{ ...columns[0], sortable: true }, columns[1]], sort: { column: "Name", descending: false }, onSortChange: seen }));
      click(button("Name"));
      expect([seen.mock.calls, names()]).toEqual([[[{ column: "Name", descending: true }]], ["Ann", "Ben", "Cleo"]]);
    });
    it("has no button that nobody listens to", () => {
      show(() => AnyTable({ ...base, columns: [{ ...columns[0], sortable: true }, sorting[1]] }));
      expect(all("thead button").map((b) => b.textContent)).toEqual(["Age"]);
    });
  });
}

describe("Table with pages", () => {
  useScreen();
  const pages = { page: 1, pageSize: 3, totalItems: 9, onPageChange: () => {}, labels: { navigation: "Pages", first: "First", previous: "Previous", next: "Next", last: "Last", page: String, position: String } as never };
  it("takes the order of rememberPagination, and does not sort one page only", () => {
    const seen = vi.fn();
    show(() => Table({ ...base, columns: [{ ...columns[0], sortable: true }], pagination: { ...pages, sort: { column: "Name", descending: true }, onSortChange: seen } }));
    expect($("thead th").getAttribute("aria-sort")).toBe("descending");
    click(button("Name"));
    expect(seen).toHaveBeenCalledWith({ column: "Name", descending: false });
    expect(() => show(() => Table({ ...base, columns: [{ ...columns[0], sortBy: (p) => p.name }], pagination: pages }))).toThrow("only one page");
  });
});
