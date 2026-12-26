import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Element, LazyColumn, Modifier, animateItem, flushSync, key, mutableStateOf, rememberSaveable, rememberSaveableStateHolder, renderComposable, ReusableContent,
  type Composition,
} from "../src/framework.ts";
import { collectItems } from "../src/lazy/lazy-items.ts";
import { LanesModel, LinesModel, lineStarts } from "../src/lazy/lazy-model.ts";
import { LazySlots } from "../src/lazy/lazy-slots.ts";
import { needsWindow, overscanOf, shiftOf, windowOf } from "../src/lazy/lazy-window.ts";

let app: Composition | undefined;
afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.restoreAllMocks();
  document.body.replaceChildren();
});
const mount = (content: () => void) => {
  const box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
  return box;
};

describe("collectItems", () => {
  const build = (reversed = false) => collectItems(({ item, items, itemsIndexed, stickyHeader }) => {
    item({ key: "top" }, () => {});
    stickyHeader(() => {});
    items(["a", "b"], { key: (x) => x, contentType: () => "letter" }, () => {});
    itemsIndexed(["c"], () => {});
    items(2, () => {});
    items([], () => {});
  }, reversed);

  it("knows every item by place, and gives positions as keys when there are none", () => {
    const all = build();
    expect([all.count, all.headers(), all.keyAt(0), all.keyAt(2), all.placeOf("b"), all.placeOf("nobody")]).toEqual([7, [1], "top", "a", 3, undefined]);
    expect([all.typeAt(0), all.typeAt(3), all.isHeader(1), all.isHeader(2)]).toEqual([undefined, "letter", true, false]);
    expect(Array.from({ length: 7 }, (_, i) => all.callAt(i).args)).toEqual([[], [], ["a"], ["b"], [0, "c"], [0], [1]]);
  });
  it("turns around for chats", () => {
    const all = build(true);
    expect([all.keyAt(6), all.placeOf("a"), all.headers(), all.callAt(0).args]).toEqual(["top", 4, [5], [1]]);
  });
  it("reads a state list anew", () => {
    const source = ["a"];
    const all = collectItems(({ items }) => items(source, () => {}));
    source[0] = "b";
    expect(all.callAt(0).args).toEqual(["a"]);
  });
});

describe("models", () => {
  it("adds up sizes and gaps, also after a change", () => {
    const m = new LinesModel({ count: 5, columns: 2, gap: 10, sizeOf: (i) => 100 + i });
    expect([m.count, m.total, m.offsetOf(1), m.offsetOf(2), m.placesOf(2)]).toEqual([3, 101 + 103 + 104 + 20, 111, 224, [4, 4]]);
    expect([m.resize(0, 201), m.resize(0, 201), m.offsetOf(2), m.unitOf(3)]).toEqual([true, false, 324, 1]);
    expect([m.between(0, 50), m.between(205, 215), m.between(-100, 9999)]).toEqual([[0, 0], [0, 1], [0, 2]]);
  });
  it("breaks lines around wide items", () => {
    expect(lineStarts(6, 3, (i) => (["full", 2, 2, 1, 5, 1] as const)[i])).toEqual([0, 1, 2, 4, 5]);
    const m = new LinesModel({ count: 6, columns: 3, gap: 0, sizeOf: () => 10, spanAt: (i) => (i === 0 ? "full" : 1) });
    expect([m.count, m.unitOf(3), m.placesOf(1)]).toEqual([3, 1, [1, 3]]);
  });
  it("fills lanes evenly, and items that were seen stay in theirs", () => {
    const m = new LanesModel({ count: 5, columns: 2, gap: 0, sizeOf: () => 100, spanAt: (i) => (i === 4 ? "full" : 1) });
    expect([0, 1, 2, 3, 4].map((i) => [m.laneOf(i), m.offsetOf(i)])).toEqual([[0, 0], [1, 0], [0, 100], [1, 100], [-1, 200]]);
    m.resize(2, 100);
    m.resize(0, 500);
    expect([m.laneOf(2), m.offsetOf(2), m.laneOf(3), m.offsetOf(4), m.total]).toEqual([0, 500, 1, 600, 700]);
    expect(m.between(550, 560)).toEqual([2, 2]);
  });
});

describe("the window", () => {
  const model = new LinesModel({ count: 1000, columns: 1, gap: 0, sizeOf: () => 50 });
  it("prepares for the direction and the speed", () => {
    expect(overscanOf(600, 0)).toEqual({ before: 300, after: 300 });
    const down = overscanOf(600, 5);
    expect([down.after > 1000, down.before < 200]).toEqual([true, true]);
    expect(overscanOf(600, -5)).toEqual({ before: down.after, after: down.before });
    expect(overscanOf(600, 1000).after).toBe(1800);
  });
  it("waits until half of the room is used up, and lets go of far too many rows", () => {
    const overscan = overscanOf(600, 0);
    const shown = windowOf(model, { start: 5000, end: 5600 }, overscan);
    expect(shown).toEqual([94, 118]);
    expect(needsWindow(model, { start: 5100, end: 5700 }, overscan, shown)).toBe(false);
    expect(needsWindow(model, { start: 5250, end: 5850 }, overscan, shown)).toBe(true);
    expect(needsWindow(model, { start: 5000, end: 5600 }, overscan, [0, 400])).toBe(true);
  });
  it("measures how far the content moved, by the first anchor that is left", () => {
    const anchors = [{ key: 1, distance: -20 }, { key: 2, distance: 30 }];
    expect(shiftOf(anchors, 0, ({ key }) => (key === 1 ? 5 : 80))).toBe(25);
    expect(shiftOf(anchors, 10, ({ key }) => (key === 1 ? undefined : 80))).toBe(60);
    expect(shiftOf(anchors, 0, () => undefined)).toBe(0);
  });
});

it("slots with a type pass to other items, the rest never do", () => {
  const items = collectItems(({ items }) => items(20, { key: (i) => i, contentType: (i) => (i % 2 ? "odd" : undefined) }, () => {}));
  const slots = new LazySlots();
  const idOf = (key: number) => slots.shown.find((s) => s.key === key)?.id;
  slots.assign(items, [0, 1, 2, 3], true);
  const [first, third] = [idOf(1), idOf(3)];
  const all = slots.assign(items, [3, 4, 5], true);
  expect([idOf(3), idOf(5), idOf(4)]).toEqual([third, first, "number:4"]);
  expect(all).toHaveLength(3);
  expect(slots.assign(items, [3, 4], true).map((s) => s.isShown)).toEqual([true, true, false]);
  expect(slots.assign(items, [3], false)).toHaveLength(1);
  expect(slots.shown[0].hasHole).toBe(true);
});

it("ReusableStateProvider finds values again in another slot", () => {
  const order = mutableStateOf(["a", "b"]);
  const seen: Record<string, { value: number }> = {};
  const box = mount(() => {
    const holder = rememberSaveableStateHolder();
    order.value.forEach((id, slot) => key(slot, () => ReusableContent(id, () => Element("p", {}, () => {
      holder.ReusableStateProvider(id, () => {
        const count = rememberSaveable(() => mutableStateOf(0));
        seen[id] = count;
        Element("b", { text: `${id}${count.value}` });
      });
    }))));
  });
  seen.a.value = 5;
  flushSync();
  const elements = [...box.children];
  order.value = ["c", "b"];
  flushSync();
  order.value = ["c", "a"];
  flushSync();
  expect(box.textContent).toBe("c0a5");
  expect([...box.children]).toEqual(elements);
});

it("elements that stay in order are left alone when others move", () => {
  const order = mutableStateOf([1, 2, 3, 4, 5]);
  const box = mount(() => {
    for (const id of order.value) key(id, () => Element("p", { text: String(id) }));
  });
  const insert = vi.spyOn(box, "insertBefore");
  const moved = (next: number[]) => {
    insert.mockClear();
    order.value = next;
    flushSync();
    expect(box.textContent).toBe(next.join(""));
    return insert.mock.calls.map(([el]) => el.textContent).sort();
  };
  expect(moved([2, 3, 4, 5, 1])).toEqual(["1"]);
  expect(moved([5, 2, 3, 6, 4, 1])).toEqual(["5", "6"]);
  expect(moved([4, 1])).toEqual([]);
  expect(moved([1, 4])).toHaveLength(1);
});

it("animateItem fades in, moves, and fades out, but only when the list changed", () => {
  const runs: { text: string; frames: Record<string, string>[]; done: () => void }[] = [];
  HTMLElement.prototype.animate = function (this: HTMLElement, frames: any) {
    const animation = { cancel() {}, onfinish: null as null | (() => void) };
    runs.push({ text: this.textContent!, frames, done: () => animation.onfinish?.() });
    return animation as unknown as Animation;
  };
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const item = this.closest("li");
    const top = item ? [...item.parentElement!.children].indexOf(item) * 50 : 0;
    return { top, left: 0, width: 100, height: 50, bottom: top + 50, right: 100 } as DOMRect;
  });
  const list = mutableStateOf(["a", "b", "c"]);
  const other = mutableStateOf(0);
  const box = mount(() => LazyColumn({}, ({ items }) => {
    void other.value;
    items(list.value, { key: (x) => x }, (x) => Element("p", { modifier: Modifier.then(animateItem()), text: x }));
  }));
  other.value++;
  flushSync();
  expect(runs).toEqual([]);
  list.value = ["b", "d", "c"];
  flushSync();
  expect(runs.map((r) => [r.text, r.frames[0]])).toEqual([["b", { translate: "0px 50px" }], ["d", { opacity: "0" }], ["a", { opacity: "1" }]]);
  expect(box.querySelectorAll("li")).toHaveLength(4);
  expect(box.querySelector("li[aria-hidden]")!.textContent).toBe("a");
  runs[2].done();
  expect(box.querySelectorAll("li")).toHaveLength(3);
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
});
