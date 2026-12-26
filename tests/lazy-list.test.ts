import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Element, LazyColumn, LazyListState, LazyVerticalGrid, LazyVerticalStaggeredGrid, flushSync, mutableStateOf, remember, rememberSaveable, renderToString,
} from "../src/framework.ts";
import { forgetPageRestored, isPageRestored } from "../src/saveable/page-position.ts";
import { FakePage } from "../src/lazy/testing.ts";

interface Row { id: number; h: number }
const rows = (count: number, h = (i: number) => 50, from = 0): Row[] => Array.from({ length: count }, (_, i) => ({ id: from + i, h: h(from + i) }));
/** 40 to 2,000 px, always the same for one row. */
const wild = (i: number) => (i % 17 === 5 ? 2000 : 40 + ((Math.abs(i) * 7919) % 360));
const Cell = (row: Row) => Element("p", { attrs: { "data-h": row.h }, text: `#${row.id}` });

let page: FakePage;
beforeEach(() => {
  page = new FakePage();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance", "requestAnimationFrame", "cancelAnimationFrame"] });
});
afterEach(() => page.close());
const rest = () => {
  vi.advanceTimersByTime(300);
  flushSync();
};

const show = (list: () => Row[], options: Parameters<typeof LazyColumn>[0] = {}) => {
  const state = (options.state ?? new LazyListState()) as LazyListState;
  page.show(() => LazyColumn({ ...options, state }, ({ items }) => items(list(), { key: (r: Row) => r.id }, (row) => Cell(row))));
  return state;
};

describe("which rows are on the page", () => {
  it("10,000 rows keep a few, and the page is as high as all of them", () => {
    const all = rows(10_000);
    const state = show(() => all);
    expect(page.items.length).toBeLessThan(40);
    expect(page.listHeight()).toBe(500_000);
    page.scrollTo(250_000);
    expect([page.blank(), page.items.length < 60, state.firstVisibleItemIndex, state.firstVisibleItemScrollOffset]).toEqual([0, true, 5000, 0]);
    page.scrollTo(250_020);
    expect([state.firstVisibleItemScrollOffset, state.canScrollBackward, state.canScrollForward, state.isScrollInProgress]).toEqual([20, true, true, true]);
    rest();
    expect([state.isScrollInProgress, state.layoutInfo.totalItemsCount, state.layoutInfo.visibleItemsInfo.length]).toEqual([false, 10_000, 13]);
    page.scrollTo(1e9);
    expect([page.texts.at(-1), page.blank(), state.canScrollForward]).toEqual(["#9999", 0, false]);
  });

  it("exports the first rows without room for the rest, and tells how many there are", () => {
    const all = rows(100);
    const App = () => LazyColumn({ label: "Rows", initialItemCount: 5 }, ({ items }) => items(all, { key: (r: Row) => r.id }, (row) => Cell(row)));
    const { html } = renderToString(App);
    expect(html.match(/<li/g)).toHaveLength(5);
    expect(html).toContain('aria-setsize="100"');
    expect(html).not.toContain("margin-block");
    page.box.innerHTML = html;
    const first = page.items[0];
    page.show(App);
    expect(page.items[0]).toBe(first);
    expect(page.listHeight()).toBe(5000);
  });

  it("short lists and keepAllItems stay complete", () => {
    const all = rows(200);
    show(() => all, { keepAllItems: true });
    expect(page.items).toHaveLength(200);
    expect(page.items[0].hasAttribute("aria-setsize")).toBe(false);
  });

  it("without layout everything is shown", () => {
    page.screen = 0;
    const all = rows(100);
    show(() => all);
    expect(page.items).toHaveLength(100);
  });

  it("prints everything", () => {
    const all = rows(100);
    show(() => all);
    window.dispatchEvent(new Event("beforeprint"));
    expect(page.items).toHaveLength(100);
    window.dispatchEvent(new Event("afterprint"));
    expect(page.items.length).toBeLessThan(40);
    expect(page.blank()).toBe(0);
  });

  it("keeps the row with the focus and its neighbours", () => {
    const all = rows(1000);
    page.show(() => LazyColumn({}, ({ items }) => items(all, { key: (r: Row) => r.id }, (row) => Element("button", { attrs: { "data-h": 50 }, text: `#${row.id}` }))));
    const button = page.items[3].querySelector("button")!;
    button.focus();
    page.scrollTo(20_000);
    expect(document.activeElement).toBe(button);
    expect(page.texts.slice(0, 4)).toEqual(["#2", "#3", "#4", page.texts[3]]);
    expect([page.blank(), page.listHeight()]).toEqual([0, 50_000]);
    button.blur();
    page.scrollTo(30_000);
    expect(page.texts).not.toContain("#3");
  });
});

describe("the reader keeps their place", () => {
  it.each([["scrolling", false], ["at rest", true]])("while rows turn out to have other heights, %s", (_, rests) => {
    const all = rows(3000, wild);
    show(() => all);
    page.scrollTo(200_000);
    rest();
    // Upwards is the hard way: every row that comes in pushes the others down.
    for (let i = 0; i < 300; i++) {
      const [before, top] = [page.texts.find((t) => page.topOf(t)! >= 0)!, 0];
      const was = page.topOf(before)! - top;
      page.scrollBy(-90);
      if (rests) rest();
      expect(page.blank()).toBe(0);
      expect(Math.abs(page.topOf(before)! - was - 90)).toBeLessThan(1);
      vi.advanceTimersByTime(16);
    }
    rest();
    expect(page.blank()).toBe(0);
  });

  it("reaches the first row exactly at the start", () => {
    const all = rows(2000, wild);
    page.above = 100;
    show(() => all);
    page.scrollTo(150_000);
    rest();
    for (let i = 0; page.position > 0 && i < 4000; i++) {
      page.scrollBy(-300);
      vi.advanceTimersByTime(16);
    }
    rest();
    expect([page.position, page.topOf("#0"), page.blank()]).toEqual([0, 100, 0]);
  });

  it("when rows are added, removed, and grow above", () => {
    const list = mutableStateOf(rows(500, wild));
    show(() => list.value);
    page.scrollTo(40_000);
    rest();
    const anchor = page.texts.find((t) => page.topOf(t)! >= 0)!;
    const top = page.topOf(anchor)!;
    const check = () => {
      flushSync();
      page.frame();
      expect(Math.abs(page.topOf(anchor)! - top)).toBeLessThan(1);
      expect(page.blank()).toBe(0);
    };
    list.value = [...rows(30, wild, -30), ...list.value];
    check();
    list.value = list.value.slice(60);
    check();
    // An image above the anchor has loaded.
    const grown = page.items.filter((el) => el.getBoundingClientRect().bottom < top).at(-1)!.textContent;
    list.value = list.value.map((r) => (`#${r.id}` === grown ? { ...r, h: r.h + 333 } : r));
    check();
  });

  it("new rows show up while the start of the list is on the screen", () => {
    const list = mutableStateOf(rows(200));
    page.above = 200;
    show(() => list.value);
    page.scrollTo(100);
    rest();
    list.value = [...rows(3, () => 50, -3), ...list.value];
    flushSync();
    expect([page.position, page.topOf("#-3")]).toEqual([100, 100]);
  });

  it("other sizes after the width changed", () => {
    const wide = mutableStateOf(false);
    const all = rows(1000, wild);
    page.show(() => LazyColumn({}, ({ items }) => {
      const factor = wide.value ? 2 : 1;
      items(all, { key: (r: Row) => r.id }, (row) => Element("p", { attrs: { "data-h": row.h * factor }, text: `#${row.id}` }));
    }));
    page.scrollTo(60_000);
    rest();
    const anchor = page.items.find((el) => el.getBoundingClientRect().bottom > 0)!.textContent!;
    const top = page.topOf(anchor)!;
    wide.value = true;
    flushSync();
    page.frame();
    expect([Math.abs(page.topOf(anchor)! - top) < 1, page.blank()]).toEqual([true, 0]);
  });
});

describe("going somewhere", () => {
  it("scrollToItem lands exactly, also far away", () => {
    const all = rows(5000, wild);
    const state = show(() => all);
    state.scrollToItem(3210, 15);
    expect([page.topOf("#3210"), page.blank(), state.firstVisibleItemIndex, state.firstVisibleItemScrollOffset]).toEqual([-15, 0, 3210, 15]);
    state.scrollToItem(0);
    expect([page.position, page.topOf("#0")]).toEqual([0, 0]);
    state.scrollToItem(99_999);
    expect(page.texts).toContain("#4999");
    expect(page.blank()).toBe(0);
  });

  it("animateScrollToItem lands exactly, and stops when the reader takes over", async () => {
    const all = rows(5000, wild);
    const state = show(() => all);
    let done = false;
    void state.animateScrollToItem(2000).then(() => (done = true));
    for (let i = 0; i < 60; i++) vi.advanceTimersByTime(16);
    await Promise.resolve();
    expect([done, Math.round(page.topOf("#2000")!)]).toEqual([true, 0]);
    void state.animateScrollToItem(0);
    vi.advanceTimersByTime(100);
    window.dispatchEvent(new Event("wheel"));
    const at = page.position;
    vi.advanceTimersByTime(500);
    expect([page.position, at > 0]).toEqual([at, true]);
  });

  it("comes back to the same row at the same page position", () => {
    const all = rows(3000, wild);
    const state = show(() => all);
    page.scrollTo(333_333);
    rest();
    const saved = JSON.parse(JSON.stringify(state.save()));
    const [first, top, at] = [page.texts.find((t) => page.topOf(t)! >= 0)!, page.topOf(page.texts.find((t) => page.topOf(t)! >= 0)!), page.position];
    expect(JSON.stringify(saved).length).toBeLessThan(500);
    page.close();
    page = new FakePage();
    show(() => all, { state: new LazyListState().load(saved) });
    expect([Math.round(page.topOf(first)! * 5) / 5, Math.abs(page.position - at) < 1, page.blank()]).toEqual([Math.round(top! * 5) / 5, true, 0]);
  });

  it("a state that outlives its list brings the next one to the same place", () => {
    const all = rows(3000, wild);
    const state = new LazyListState();
    const isShown = mutableStateOf(true);
    page.show(() => { if (isShown.value) LazyColumn({ state }, ({ items }) => items(all, { key: (r: Row) => r.id }, (row) => Cell(row))); });
    page.scrollTo(90_000);
    rest();
    const first = state.firstVisibleItemIndex;
    isShown.value = false;
    flushSync();
    page.scrollTo(0);
    isShown.value = true;
    flushSync();
    expect([state.firstVisibleItemIndex, page.blank()]).toEqual([first, 0]);
  });

  it("tells the router that the page is back in place, but only for a saved position", () => {
    const all = rows(3000, wild);
    forgetPageRestored();
    const state = show(() => all);
    page.scrollTo(90_000);
    rest();
    expect(isPageRestored()).toBe(false);
    const saved = state.save()!;
    page.close();
    page = new FakePage();
    page.above = 300;
    show(() => all, { state: new LazyListState().load(saved) });
    expect([isPageRestored(), Math.round(page.position) !== 90_000, page.blank()]).toEqual([true, true, 0]);
  });

  it("does not jump to old rows long after the page was opened", () => {
    const list = mutableStateOf<Row[]>([]);
    show(() => list.value, { state: new LazyListState().load({ index: 50, offset: 10, first: 50, before: 2500, sizes: [] }) });
    vi.advanceTimersByTime(11_000);
    list.value = rows(200);
    flushSync();
    expect(page.position).toBe(0);
  });

  it("waits for rows that load later, unless the reader scrolls", () => {
    const list = mutableStateOf<Row[]>([]);
    const state = new LazyListState().load({ index: 50, offset: 10, first: 50, before: 2500, sizes: [] });
    show(() => list.value, { state });
    list.value = rows(200);
    flushSync();
    expect([page.position, page.topOf("#50")]).toEqual([2510, -10]);
    page.close();
    page = new FakePage();
    list.value = [];
    show(() => list.value, { state: new LazyListState().load({ index: 50, offset: 10, first: 50, before: 2500, sizes: [] }) });
    window.dispatchEvent(new Event("wheel"));
    list.value = rows(200);
    flushSync();
    expect(page.position).toBe(0);
  });
});

describe("a chat", () => {
  const chat = (list: () => Row[]) => {
    const state = new LazyListState();
    page.show(() => LazyColumn({ state, scroll: "self", reverseLayout: true }, ({ items }) => items(list(), { key: (r: Row) => r.id }, (row) => Cell(row))));
    return state;
  };
  /** The newest message has the highest number and comes first in the list. */
  const history = (count: number, from = 0) => rows(count, wild, from).reverse();
  const bottom = (text: string) => page.items.find((el) => el.textContent === text)!.getBoundingClientRect().bottom;

  it("starts at the end, reads from old to new, and follows new messages", () => {
    const list = mutableStateOf(history(300));
    const state = chat(() => list.value);
    expect([bottom("#299"), page.texts.at(-1), page.blank(), state.firstVisibleItemIndex]).toEqual([600, "#299", 0, 0]);
    list.value = [...history(2, 300), ...list.value];
    flushSync();
    expect(bottom("#301")).toBe(600);
    page.screen = 400;
    page.frame();
    expect(bottom("#301")).toBe(400);
  });

  it("stays where the reader is, for new and for older messages", () => {
    const list = mutableStateOf(history(300));
    const state = chat(() => list.value);
    page.scrollBy(-5000);
    rest();
    const anchor = page.texts.find((t) => page.topOf(t)! >= 0)!;
    const top = page.topOf(anchor)!;
    list.value = [...history(3, 300), ...list.value];
    flushSync();
    expect(page.topOf(anchor)).toBe(top);
    list.value = [...list.value, ...history(40, -40)];
    flushSync();
    expect(Math.abs(page.topOf(anchor)! - top)).toBeLessThan(1);
    state.scrollToItem(0);
    expect([bottom("#302"), page.blank()]).toEqual([600, 0]);
  });
});

describe("rows", () => {
  it("rememberSaveable survives scrolling away, remember does not, with and without shared elements", () => {
    for (const contentType of [undefined, () => "row"]) {
      const all = rows(1000);
      const counts = new Map<number, { saved: { value: number }; plain: { value: number } }>();
      page.show(() => LazyColumn({}, ({ items }) => items(all, { key: (r: Row) => r.id, contentType }, (row) => {
        const saved = rememberSaveable(() => mutableStateOf(0));
        const plain = remember(() => mutableStateOf(0));
        counts.set(row.id, { saved, plain });
        Cell(row);
      })));
      counts.get(2)!.saved.value = 7;
      counts.get(2)!.plain.value = 7;
      for (const at of [5000, 9000, 20_000, 0]) page.scrollTo(at);
      expect([counts.get(2)!.saved.value, counts.get(2)!.plain.value]).toEqual([7, 0]);
      page.close();
      page = new FakePage();
    }
  });

  it("uses elements again for the same type only", () => {
    const all = rows(1000);
    const seen = new Set<Element>();
    page.show(() => LazyColumn({}, ({ items }) => items(all, { key: (r: Row) => r.id, contentType: () => "row" }, (row) => Cell(row))));
    for (let at = 0; at < 20_000; at += 400) {
      page.scrollTo(at);
      for (const el of page.items) seen.add(el);
    }
    expect(page.blank()).toBe(0);
    expect(seen.size).toBeLessThan(80);
  });

  it("rows that stay are not moved on the page, so they keep the focus", () => {
    const all = rows(1000);
    page.show(() => LazyColumn({}, ({ items }) => items(all, { key: (r: Row) => r.id, contentType: () => "row" }, (row) => Cell(row))));
    page.scrollTo(3000);
    const stays = page.items.find((el) => page.topOf(el.textContent!) === 200)!;
    const insert = vi.spyOn(page.list, "insertBefore");
    page.scrollTo(3400);
    expect(insert.mock.calls.length).toBeGreaterThan(0);
    expect(insert.mock.calls.map(([el]) => el)).not.toContain(stays);
  });

  it("a sticky header stays on the page while its rows show", () => {
    page.show(() => LazyColumn({}, ({ items, stickyHeader }) => {
      for (let g = 0; g < 10; g++) {
        const group = g;
        stickyHeader({ key: `h${group}` }, () => Element("h2", { attrs: { "data-h": 30 }, text: `Group ${group}` }));
        items(rows(100, () => 50, group * 100), { key: (r) => r.id }, (row) => Cell(row));
      }
    }));
    page.scrollTo(5030 * 4 + 2000);
    expect(page.texts[0]).toBe("Group 4");
    expect([page.blank(), page.listHeight()]).toEqual([0, 50_300]);
  });

  it("reports a key that is used twice", () => {
    expect(() => show(() => [{ id: 1, h: 1 }, { id: 1, h: 1 }])).toThrow('the key "1" is used twice');
  });
});

describe("grids", () => {
  it("renders whole lines and follows the number of columns", () => {
    const all = rows(1000, (i) => 100 + (i % 3) * 20);
    page.columns = 3;
    page.gap = 10;
    const state = new LazyListState();
    page.show(() => LazyVerticalGrid({ state, columns: 3, gap: 10 }, ({ items }) => items(all, { key: (r: Row) => r.id }, (row) => Cell(row))));
    page.scrollTo(15_000);
    expect(page.blank()).toBe(0);
    expect(Number(page.texts[0].slice(1)) % 3).toBe(0);
    rest();
    const first = state.firstVisibleItemIndex;
    page.columns = 2;
    page.frame();
    expect(page.blank()).toBe(0);
    expect(Math.abs(state.firstVisibleItemIndex - first)).toBeLessThan(2);
    expect(Number(page.texts[0].slice(1)) % 2).toBe(0);
  });

  it("puts staggered items into columns and keeps few of them", () => {
    const all = rows(1000, wild);
    page.columns = 2;
    page.show(() => LazyVerticalStaggeredGrid({ columns: 2 }, ({ items }) => items(all, { key: (r: Row) => r.id }, (row) => Cell(row))));
    expect([page.items[0].style.gridColumn, page.items[1].style.gridColumn]).toEqual(["1 / 2", "2 / 3"]);
    page.scrollTo(30_000);
    rest();
    expect(page.blank()).toBe(0);
    expect(page.items.length).toBeLessThan(60);
  });
});

it("a list inside a row of another list leaves one correction at one", () => {
  const sizes = mutableStateOf(rows(60, () => 400));
  const Inside = () => LazyColumn({}, ({ items }) => items(8, (i) => Element("b", { attrs: { "data-inside": i } })));
  // The rows of the inner list lie below each other in their own row, 40 px each.
  const outside = vi.mocked(globalThis.Element.prototype.getBoundingClientRect).getMockImplementation() as (this: Element) => DOMRect;
  vi.spyOn(globalThis.Element.prototype, "getBoundingClientRect").mockImplementation(function (this: globalThis.Element) {
    const around = this.parentElement?.closest("li");
    if (!around) return outside.call(this);
    if (this.matches("p")) return outside.call(around);
    const { top } = outside.call(around);
    const at = Number((this.matches("b") ? this : this.querySelector("b"))?.getAttribute("data-inside") ?? 0);
    const [start, height] = this.matches("ul") ? [top, 320] : [top + at * 40, 40];
    return { top: start, bottom: start + height, height, left: 0, right: 400, width: 400 } as DOMRect;
  });
  page.show(() => LazyColumn({}, ({ items }) => items(sizes.value, { key: (r: Row) => r.id }, (row) => {
    Cell(row);
    if (row.id === 10) Inside();
  })));
  page.frame();
  page.scrollTo(4100);
  rest();
  sizes.value = sizes.value.map((row) => (row.id === 9 ? { ...row, h: 500 } : row));
  flushSync();
  page.frame();
  page.frame();
  rest();
  expect(page.position).toBe(4200);
});
