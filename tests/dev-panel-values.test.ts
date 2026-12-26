import { describe, expect, it } from "vitest";
import { hasSameContent } from "../src/dev/panel/same-content.ts";
import { sourceText } from "../src/dev/panel/source-text.ts";
import { parseTyped } from "../src/dev/panel/value-view.ts";
import { seeValue, type Field } from "../src/dev/panel/values.ts";
import { derivedStateOf, mutableStateListOf, mutableStateMapOf, mutableStateOf, mutableStateSetOf } from "../src/framework.ts";
import { withObserver, type Observer } from "../src/runtime/state.ts";

const field = (fields: Field[], name: string): Field => fields.find((each) => each.name === name)!;

describe("values in the developer panel", () => {
  it("are described in one line", () => {
    const lines: [unknown, string][] = [
      ["Ada", '"Ada"'], [3, "3"], [null, "null"], [undefined, "undefined"], [[], "[]"], [[1, "a"], '[1, "a"]'], [[{}, {}], "2 items"], [[{}], "1 item"],
      [{ id: 1, at: { x: 1 } }, "{ id: 1, at: {…} }"], [new Map([[1, 2]]), "Map(1)"], [new Date(0), "1970-01-01T00:00:00.000Z"], [new Date(Number.NaN), "Invalid Date"],
      [new Error("no"), "Error: no"], [function save() {}, "ƒ save"], [class Shop {}, "class Shop"], [document.createElement("p"), "<p>"], [mutableStateOf(5), "5"],
      [mutableStateListOf(1, 2), "[1, 2]"], [mutableStateMapOf(["a", 1]), "SnapshotStateMap(1)"], [10n, "10n"],
    ];
    for (const [value, text] of lines) expect(seeValue(value).text).toBe(text);
    expect(seeValue("x".repeat(500)).text).toHaveLength(83);
  });

  it("are looked at without running anything or counting as a read", () => {
    let calls = 0;
    const derived = derivedStateOf(() => ++calls);
    const list = mutableStateListOf({ id: 1 });
    const value = { get price() { calls++; return 1; }, derived, list, count: mutableStateOf(1) };
    const observer: Observer = { deps: new Set(), notify() {} };
    withObserver(observer, () => {
      for (const { value: part } of seeValue(value).fields()) seeValue(part).fields();
    });
    expect([calls, observer.deps.size]).toEqual([0, 0]);
    expect(field(seeValue(value).fields(), "price").isGetter).toBe(true);
    expect(seeValue(derived)).toMatchObject({ text: "(not worked out yet)", holder: "derived", change: undefined });
  });

  it("can be changed where something notices it, also deep inside of a state", () => {
    const state = mutableStateOf({ isOpen: false, people: [{ name: "Ada" }] });
    const before = state.value;
    const people = seeValue(field(seeValue(state).fields(), "people").value, field(seeValue(state).fields(), "people").change);
    const first = seeValue(people.fields()[0].value, people.fields()[0].change);
    field(first.fields(), "name").change!("Grace");
    expect(state.value).toEqual({ isOpen: false, people: [{ name: "Grace" }] });
    expect(before.people[0].name).toBe("Ada");

    const [list, map] = [mutableStateListOf("a", "b"), mutableStateMapOf(["a", 1])];
    seeValue(list).fields()[1].change!("c");
    seeValue(map).fields()[0].change!(2);
    expect([[...list], map.get("a")]).toEqual([["a", "c"], 2]);
  });

  it("cannot be changed where nothing would run again", () => {
    class Shop { name = "x"; open = mutableStateOf(true); }
    expect(seeValue({ a: 1 }).fields()[0].change).toBeUndefined();
    expect(field(seeValue(new Shop()).fields(), "name").change).toBeUndefined();
    expect(seeValue(field(seeValue(new Shop()).fields(), "open").value).change).toBeTypeOf("function");
    expect(field(seeValue(mutableStateOf(new Shop())).fields(), "name").change).toBeUndefined();
    expect(seeValue(mutableStateSetOf("a")).fields()[0].change).toBeUndefined();
  });

  it("are read from what somebody typed", () => {
    expect([parseTyped("12", "a"), parseTyped("12", 1), parseTyped("1,5", 1), parseTyped("", 1), parseTyped("x", 1)]).toEqual(["12", 12, 1.5, undefined, undefined]);
  });

  it("are compared by content only up to a size", () => {
    expect(hasSameContent({ a: [1, { b: new Date(1) }] }, { a: [1, { b: new Date(1) }] })).toBe(true);
    expect(hasSameContent({ a: 1 }, { a: 1, b: undefined })).toBe(false);
    expect(hasSameContent([1], { 0: 1 })).toBe(false);
    const long = () => Array.from({ length: 1000 }, (_, id) => ({ id }));
    expect(hasSameContent(long(), long())).toBe(false);
  });
});

describe("the text of a function", () => {
  it("names its parameters", () => {
    const [plain, taken, single, rest] = [
      (post: string, size = "a,b)", modifier = { a: [1, 2] }) => [post, size, modifier], ({ id }: { id: number }, content: () => void) => [id, content],
      new Function("return post => post")() as () => void, function many(first: number, ...others: number[]) { return [first, others]; },
    ];
    expect(sourceText(plain).parameters).toEqual(["post", "size", "modifier"]);
    expect(sourceText(taken).parameters).toEqual([null, "content"]);
    expect(sourceText(single).parameters).toEqual(["post"]);
    expect(sourceText(rest).parameters).toEqual(["first", "others"]);
    expect(sourceText(() => {}).parameters).toEqual([]);
  });

  it("knows the calls that the plugin gave a key", () => {
    const fn = new Function('return (a) => { $c("k3f:1", Column, () => $c$1("k3f:2", Text)); $m("k3f:m3", () => 1); (0,x.$r)("k3f:4", remember); }')() as () => void;
    expect(sourceText(fn)).toMatchObject({ file: "k3f" });
    expect([...sourceText(fn).calls]).toEqual(["k3f:1", "k3f:2", "k3f:4"]);
  });
});
