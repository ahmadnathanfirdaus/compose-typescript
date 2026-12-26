import { describe, expect, it } from "vitest";
import { layOutColumns } from "../src/basic/data-table/column-layout.ts";
import { numberFormatOf, toClipboardText, toCsv } from "../src/basic/data-table/csv.ts";
import { nextCell } from "../src/basic/data-table/grid-keys.ts";
import { isSelected, NOTHING, rangeBetween, select } from "../src/basic/data-table/selection.ts";
import { filterRows, isBlank, nextSort, searchRows, sortRows } from "../src/basic/data-table/table-query.ts";
import type { DataColumn } from "../src/framework.ts";

interface Person { name: string; age: number | null; city: string; active: boolean; joined: Date }
const people: Person[] = [
  { name: "Budi", age: 30, city: "Malmö", active: true, joined: new Date("2024-05-01") },
  { name: "ani", age: null, city: "Bandung", active: false, joined: new Date("2023-01-09") },
  { name: "Citra 10", age: 9, city: "Bandung", active: true, joined: new Date("2025-02-03") },
  { name: "Citra 9", age: 100, city: "Medan", active: false, joined: new Date("2022-12-31") },
];
const columns: DataColumn<Person>[] = [
  { id: "name", header: "Name", value: (p) => p.name, filter: { type: "text" } },
  { id: "age", header: "Age", value: (p) => p.age, filter: { type: "range" }, descendingFirst: true },
  { id: "city", header: "City", value: (p) => p.city, filter: { type: "choice", options: [] } },
  { id: "active", header: "Active", value: (p) => p.active, filter: { type: "boolean" }, searchable: false },
  { id: "joined", header: "Joined", value: (p) => p.joined },
  { id: "long", header: "Long", filter: { type: "custom", content: () => {}, matches: (p, n) => p.name.length > (n as number) }, compare: (a, b) => a.name.length - b.name.length },
];
const names = (rows: readonly Person[]) => rows.map((p) => p.name);

describe("finding rows", () => {
  it("searches all words in any column, without accents and capitals", () => {
    expect(names(searchRows(people, columns, "BANDUNG citra"))).toEqual(["Citra 10"]);
    expect(names(searchRows(people, columns, "malmo"))).toEqual(["Budi"]);
    expect(names(searchRows(people, columns, "true"))).toEqual([]);
    expect(searchRows(people, columns, "  ")).toBe(people);
  });
  it("filters by the kind of column", () => {
    const by = (filters: Record<string, unknown>) => names(filterRows(people, columns, filters));
    expect(by({ name: "citra" })).toEqual(["Citra 10", "Citra 9"]);
    expect(by({ age: { min: 9, max: 30 } })).toEqual(["Budi", "Citra 10"]);
    expect(by({ city: ["Medan", "Malmö"], active: false })).toEqual(["Citra 9"]);
    expect(by({ long: 4 })).toEqual(["Citra 10", "Citra 9"]);
    expect(filterRows(people, columns, { name: "", city: [], age: {} })).toBe(people);
    expect([isBlank(false), isBlank(0), isBlank({ min: undefined })]).toEqual([false, false, true]);
  });
  it("sorts by kind, by several columns, and puts missing values last", () => {
    const by = (...sort: [string, boolean][]) => names(sortRows(people, columns, sort.map(([column, descending]) => ({ column, descending })), "en"));
    expect(by(["name", false])).toEqual(["ani", "Budi", "Citra 9", "Citra 10"]);
    expect(by(["age", false])).toEqual(["Citra 10", "Budi", "Citra 9", "ani"]);
    expect(by(["age", true])).toEqual(["Citra 9", "Budi", "Citra 10", "ani"]);
    expect(by(["city", false], ["name", true])).toEqual(["Citra 10", "ani", "Budi", "Citra 9"]);
    expect(by(["joined", false])[0]).toBe("Citra 9");
    expect(by(["long", false])[0]).toBe("ani");
    expect(sortRows(people, columns, [{ column: "nobody", descending: false }], "en")).toBe(people);
  });
  it("goes through the orders of a header", () => {
    const [name, age] = columns;
    const once = nextSort([], name, false);
    const twice = nextSort(once, name, false);
    expect([once, twice, nextSort(twice, name, false)]).toEqual([[{ column: "name", descending: false }], [{ column: "name", descending: true }], []]);
    expect(nextSort(once, age, true)).toEqual([{ column: "name", descending: false }, { column: "age", descending: true }]);
    expect(nextSort(once, age, false)).toEqual([{ column: "age", descending: true }]);
    expect(nextSort(twice, name, false, false)).toEqual(once);
  });
});

describe("files", () => {
  interface Cell { text: string; n: number }
  const cells: DataColumn<Cell>[] = [{ id: "t", header: "Text", value: (c) => c.text }, { id: "n", header: "Number", value: (c) => c.n }, { id: "x", header: "Buttons" }];
  it("uses the separator of the language and quotes what needs it", () => {
    expect([numberFormatOf("en"), numberFormatOf("id")]).toEqual([{ decimal: ".", separator: "," }, { decimal: ",", separator: ";" }]);
    expect(toCsv([{ text: 'say "hi", you', n: -1.5 }], cells, "en")).toBe('\ufeffText,Number\r\n"say ""hi"", you",-1.5\r\n');
    expect(toCsv([{ text: "a, b;c\nd", n: 1.5 }], cells, "id")).toBe('\ufeffText;Number\r\n"a, b;c\nd";1,5\r\n');
  });
  it("never lets a spreadsheet run what people typed", () => {
    for (const text of ["=1+1", "+1", "-1", "@SUM(A1)", "\t=1", " =1", "＝1"]) {
      expect(toCsv([{ text, n: 0 }], cells, "en").split("\r\n")[1].replace(/^"/, "").startsWith("'")).toBe(true);
    }
    expect(toCsv([{ text: "a=b", n: 0 }], cells, "en")).toContain("\r\na=b,0");
  });
  it("copies as cells", () => {
    expect(toClipboardText([{ text: "a\tb\nc", n: 2 }, { text: "=x", n: 3 }], cells, "en")).toBe("Text\tNumber\na b c\t2\n'=x\t3");
  });
});

it("lays out pinned, flexible, and tool columns", () => {
  const all: DataColumn<object>[] = [
    { id: "a", header: "A" }, { id: "b", header: "B", pin: "start", width: 200 }, { id: "c", header: "C", minWidth: 90, width: 100 },
    { id: "d", header: "D", pin: "end" }, { id: "e", header: "E", pin: "end", width: 80 }, { id: "f", header: "F" },
  ];
  const { columns, minWidth, isFixed } = layOutColumns(all, { hidden: (c) => c.id === "f", widths: { c: 40 }, tools: ["select"] });
  expect(columns.map((c) => [c.id, c.width, c.pin, c.inset])).toEqual([
    ["select", 48, "start", 0], ["b", 200, "start", 48], ["a", null, undefined, 0], ["c", 90, undefined, 0], ["d", 160, "end", 80], ["e", 80, "end", 0],
  ]);
  expect([minWidth, isFixed]).toEqual([48 + 200 + 120 + 90 + 160 + 80, false]);
  expect(layOutColumns(all, { hidden: (c) => c.id !== "b", widths: {}, tools: [] })).toMatchObject({ minWidth: 200, isFixed: true });
});

it("selects rows, ranges, and everything", () => {
  const page = [1, 2, 3, 4, 5];
  const some = select(NOTHING, [2, 3], true, page);
  expect([isSelected(some, 2), isSelected(some, 4)]).toEqual([true, false]);
  expect([rangeBetween(page, 4, 2), rangeBetween(page, null, 2), rangeBetween(page, 99, 2)]).toEqual([[2, 3, 4], [2], [2]]);
  const everything = { keys: new Set<number>(), isAll: true };
  expect(isSelected(everything, 99)).toBe(true);
  expect(select(everything, [2], false, page)).toEqual({ keys: new Set([1, 3, 4, 5]), isAll: false });
});

it("arrow keys move between cells", () => {
  const size = { rows: 30, columns: 4 };
  const go = (row: number, column: number, key: string, isWhole = false, isMirrored = false) => {
    const to = nextCell({ row, column }, size, key, isWhole, isMirrored);
    return to && [to.row, to.column];
  };
  expect([go(0, 0, "ArrowUp"), go(-1, 0, "ArrowUp"), go(29, 3, "ArrowDown"), go(5, 3, "ArrowRight")]).toEqual([[-1, 0], [-1, 0], [29, 3], [5, 3]]);
  expect([go(5, 1, "ArrowRight", false, true), go(5, 2, "Home"), go(5, 2, "End", true), go(5, 2, "Home", true)]).toEqual([[5, 0], [5, 0], [29, 3], [0, 0]]);
  expect([go(5, 2, "PageDown"), go(5, 2, "PageUp"), go(5, 2, "a")]).toEqual([[15, 2], [0, 2], null]);
});
