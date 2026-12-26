import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Pager, ViewModel, flushSync, mutableStateOf, numberedPages, rememberPager, rememberPagination, renderComposable, renderToString,
  type Composition, type Content, type CursorPage, type PagerOptions, type PaginationState,
} from "../src/framework.ts";
import { InfiniteList, Pagination, Table, Text, type InfiniteListProps, type PaginationProps } from "../src/ui/index.ts";
import { pageSlots } from "../src/paging/page-numbers.ts";
import { countRuns, renderWithRouter } from "../src/testing/index.ts";

interface Item {
  id: number;
  name?: string;
}
const items = (...ids: number[]): Item[] => ids.map((id) => ({ id }));
const page = (ids: number[], nextCursor: string | null = null, totalItems?: number): CursorPage<Item> => ({ items: items(...ids), nextCursor, totalItems });
const settle = async () => {
  await new Promise((done) => setTimeout(done, 0));
  flushSync();
};

/** A source that only answers when the test says so. */
const manualSource = () => {
  const calls: { cursor: string | null; signal: AbortSignal; answer: (p: CursorPage<Item>) => Promise<void>; fail: (e: unknown) => Promise<void> }[] = [];
  const source = (cursor: string | null, signal: AbortSignal) => new Promise<CursorPage<Item>>((resolve, reject) => {
    calls.push({
      cursor, signal,
      answer: (p) => { resolve(p); return settle(); },
      fail: (e) => { reject(e); return settle(); },
    });
  });
  return { calls, source };
};
const createPager = (options: Partial<PagerOptions<Item>> = {}) => {
  const { calls, source } = manualSource();
  const stop = new AbortController();
  return { calls, stop, pager: new Pager<Item>({ scope: stop.signal, source, itemKey: (x) => x.id, ...options }) };
};
const ids = (pager: Pager<Item>) => pager.items.map((x) => x.id);

describe("Pager", () => {
  it("loads page after page until the end, and shows an item once", async () => {
    const { pager, calls } = createPager();
    expect([pager.refreshState.status, pager.hasLoaded, pager.isEmpty]).toEqual(["loading", false, false]);
    pager.loadMore();
    await calls[0].answer(page([1, 2], "b", 4));
    expect([ids(pager), pager.hasMore, pager.totalItems, pager.refreshState.status]).toEqual([[1, 2], true, 4, "idle"]);
    pager.loadMore();
    pager.loadMore();
    expect([calls.map((c) => c.cursor), pager.appendState.status]).toEqual([[null, "b"], "loading"]);
    await calls[1].answer(page([2, 3, 4], null, 4));
    pager.loadMore();
    expect([ids(pager), pager.hasMore, calls.length]).toEqual([[1, 2, 3, 4], false, 2]);
  });

  it("repeats exactly the request that failed", async () => {
    const { pager, calls } = createPager();
    await calls[0].fail(new Error("a"));
    expect([pager.refreshState.status, (pager.error as Error).message]).toEqual(["error", "a"]);
    pager.retry();
    await calls[1].answer(page([1], "b"));
    pager.loadMore();
    await calls[2].fail(new Error("b"));
    pager.loadMore();
    expect([calls.length, pager.appendState.status, ids(pager)]).toEqual([3, "error", [1]]);
    pager.retry();
    expect(calls.map((c) => c.cursor)).toEqual([null, null, "b", "b"]);
    await calls[3].answer(page([2]));
    expect([ids(pager), pager.error]).toEqual([[1, 2], null]);
    pager.retry();
    expect(calls).toHaveLength(4);
  });

  it("keeps old items while refreshing and drops the next page that was on its way", async () => {
    const { pager, calls } = createPager();
    await calls[0].answer(page([1, 2], "b"));
    pager.loadMore();
    pager.refresh();
    expect([calls[1].signal.aborted, ids(pager), pager.appendState.status, pager.refreshState.status]).toEqual([true, [1, 2], "idle", "loading"]);
    await calls[1].answer(page([9]));
    expect(ids(pager)).toEqual([1, 2]);
    await calls[2].fail(new Error("x"));
    expect([ids(pager), pager.refreshState.status, pager.hasMore]).toEqual([[1, 2], "error", true]);
    pager.retry();
    await calls[3].answer(page([3, 1]));
    expect([ids(pager), pager.hasMore]).toEqual([[3, 1], false]);
  });

  it("changes items at once and can undo that", async () => {
    const { pager, calls } = createPager();
    await calls[0].answer(page([1, 2, 3], null, 3));
    const undoRemove = pager.remove(2);
    expect([ids(pager), pager.totalItems]).toEqual([[1, 3], 2]);
    undoRemove();
    undoRemove();
    expect([ids(pager), pager.totalItems]).toEqual([[1, 2, 3], 3]);
    const undoUpdate = pager.update(3, (x) => ({ ...x, name: "new" }));
    expect(pager.items[2].name).toBe("new");
    undoUpdate();
    expect(pager.items[2].name).toBeUndefined();
    const undoPrepend = pager.prepend({ id: 9 });
    pager.prepend({ id: 3 });
    expect([ids(pager), pager.totalItems]).toEqual([[3, 9, 1, 2], 4]);
    undoPrepend();
    expect([ids(pager), pager.totalItems]).toEqual([[3, 1, 2], 3]);
    pager.update(77, () => ({ id: 0 }))();
    pager.remove(77)();
    expect(ids(pager)).toEqual([3, 1, 2]);
  });

  it("does not lose changes that a running refresh does not know about", async () => {
    const { pager, calls } = createPager();
    await calls[0].answer(page([1, 2]));
    pager.refresh();
    pager.prepend({ id: 5 });
    pager.remove(1);
    await calls[1].answer(page([1, 2, 3]));
    expect(ids(pager)).toEqual([5, 2, 3]);
    pager.refresh();
    await calls[2].answer(page([5, 1, 2]));
    expect(ids(pager)).toEqual([5, 1, 2]);
  });

  it("walks through numbered pages", async () => {
    const source = vi.fn(async (n: number, size: number) => ({ items: items(n * 10, n * 10 + 1).slice(0, n === 2 ? 1 : 2), page: n, pageSize: size, totalItems: 3 }));
    const { pager } = createPager({ source: numberedPages(source, 2) });
    await settle();
    pager.loadMore();
    await settle();
    expect([ids(pager), pager.hasMore, pager.totalItems, source.mock.calls.map(([n, size]) => [n, size])]).toEqual([[10, 11, 20], false, 3, [[1, 2], [2, 2]]]);
  });

  it("asks for the next page when the end comes near", async () => {
    const { pager, calls } = createPager({ prefetchDistance: 1, initialPage: page([1, 2, 3, 4], "b") });
    expect(calls).toHaveLength(0);
    pager.onItemVisible(1);
    expect(calls).toHaveLength(0);
    pager.onItemVisible(2);
    expect(calls).toHaveLength(1);
  });

  it("stops with its scope", async () => {
    const { calls, source } = manualSource();
    class Screen extends ViewModel {
      readonly list = new Pager<Item>({ scope: this.viewModelScope, source, itemKey: (x) => x.id });
    }
    const vm = new Screen();
    vm.clear();
    expect(calls[0].signal.aborted).toBe(true);
    await calls[0].answer(page([1]));
    expect(vm.list.hasLoaded).toBe(false);

    const other = createPager();
    other.stop.abort();
    expect(other.calls[0].signal.aborted).toBe(true);
  });
});

let box: HTMLElement;
let app: Composition | undefined;
const watched = new Map<globalThis.Element, () => void>();
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", class {
    private el: globalThis.Element | undefined;
    constructor(private readonly report: (entries: { isIntersecting: boolean }[]) => void) {}
    observe(el: globalThis.Element) {
      this.el = el;
      watched.set(el, () => this.report([{ isIntersecting: true }]));
    }
    disconnect() { if (this.el) watched.delete(this.el); }
  });
  document.body.innerHTML = "";
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  watched.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const show = (content: Content) => (app = renderComposable(box, content));
const $ = <E extends HTMLElement>(sel: string) => box.querySelector<E>(sel)!;

const labels = { loading: "Loading", empty: "Empty", failed: "Failed", retry: "Retry", loadMore: "More", end: "The end", loadedMore: (n: number) => `${n} more` };
const Row = (item: Item) => Text(`#${item.id}${item.name ?? ""}`);

describe("InfiniteList", () => {
  const setup = (options: Partial<PagerOptions<Item>> = {}, props: Partial<InfiniteListProps<Item>> = {}) => {
    const { pager, calls } = createPager(options);
    show(() => InfiniteList({ pager, labels, label: "Rows", ...props }, (item) => Row(item)));
    return { pager, calls };
  };
  const texts = () => [...box.querySelectorAll("li")].map((li) => li.textContent);
  const button = () => [...box.querySelectorAll("button")].map((b) => b.textContent).join();

  it("goes from the first page to the end by scrolling", async () => {
    const { calls } = setup({ prefetchDistance: 1 });
    expect($("ul")).toBeNull();
    await calls[0].answer(page([1, 2, 3], "b"));
    expect([texts(), $("ul").getAttribute("aria-label"), $("li").getAttribute("aria-setsize"), button()]).toEqual([["#1", "#2", "#3"], "Rows", "-1", "More"]);
    // The second item, because one is left after it, and the spot below the list.
    expect([...watched.keys()].map((el) => el.textContent)).toEqual(["#2", ""]);
    watched.get($("li:nth-child(2)"))!();
    flushSync();
    expect([calls[1].cursor, watched.size]).toEqual(["b", 0]);
    await calls[1].answer(page([4]));
    expect([texts().length, box.textContent!.includes("The end"), button(), $("li").hasAttribute("aria-setsize"), watched.size]).toEqual([4, true, "", false, 0]);
    expect($("ul ~ [role=status]").textContent).toBe("1 more");
  });

  it("the button does the same and leaves the focus at the first new item", async () => {
    const { calls } = setup({ initialPage: page([1, 2], "b", 4) }, { autoLoad: false });
    expect(watched.size).toBe(0);
    expect([$("li").getAttribute("aria-posinset"), $("li").getAttribute("aria-setsize")]).toEqual(["1", "4"]);
    $("button").focus();
    $("button").click();
    await calls[0].fail(new Error("x"));
    expect([button(), box.textContent]).toEqual(["Retry", expect.stringContaining("Failed")]);
    expect(document.activeElement).toBe($("button"));
    $("button").click();
    await calls[1].answer(page([3, 4]));
    expect(document.activeElement!.textContent).toBe("#3");
  });

  it("keeps the button while loading, so the focus is not lost", async () => {
    vi.useFakeTimers();
    setup({ initialPage: page([1], "b") }, { loadingMore: () => Text("wait") });
    $("button").focus();
    $("button").click();
    await vi.advanceTimersByTimeAsync(300);
    flushSync();
    expect([box.textContent, document.activeElement, $("button").getAttribute("aria-disabled")]).toEqual([expect.stringContaining("wait"), $("button"), "true"]);
  });

  it("handles nothing at all, a failed start, and a failed refresh", async () => {
    const { pager, calls } = setup();
    await calls[0].fail(new Error("x"));
    expect(button()).toBe("Retry");
    $("button").click();
    await calls[1].answer(page([]));
    expect([box.textContent!.includes("Empty"), $("li")]).toEqual([true, null]);
    pager.prepend({ id: 1 });
    pager.refresh();
    await calls[2].fail(new Error("x"));
    expect([texts(), button()]).toEqual([["#1"], "Retry"]);
  });

  it("only draws the item that changed", async () => {
    const { pager } = setup({ initialPage: page([1, 2, 3]) });
    const changed = await countRuns(() => { pager.update(2, (x) => ({ ...x, name: "!" })); });
    expect(texts()).toEqual(["#1", "#2!", "#3"]);
    expect(changed.byName.find(([name]) => name === "Row")).toEqual(["Row", 1]);
    const added = await countRuns(() => { pager.prepend({ id: 9 }); });
    expect(added.byName.find(([name]) => name === "Row")).toEqual(["Row", 1]);
  });

  it("puts items from load() in the exported HTML", () => {
    const { pager } = createPager({ initialPage: page([1], "b") });
    const App = () => InfiniteList({ pager, labels }, (item) => Row(item));
    const { html } = renderToString(App);
    expect(html).toContain("#1");
    box.innerHTML = html;
    show(App);
    expect(box.innerHTML).toBe(html);
  });

  it("rememberPager starts when shown, and starts over for another key", async () => {
    const { calls, source } = manualSource();
    const query = mutableStateOf("a");
    const App = () => InfiniteList({ pager: rememberPager(query.value, { source, itemKey: (x: Item) => x.id }), labels }, (item) => Row(item));
    renderToString(App);
    expect(calls).toHaveLength(0);
    show(App);
    await calls[0].answer(page([1]));
    query.value = "b";
    flushSync();
    expect([calls[0].signal.aborted, calls.length]).toEqual([true, 2]);
    // The old answer stays until the new one is there.
    expect(texts()).toEqual(["#1"]);
    await calls[1].answer(page([2]));
    expect(texts()).toEqual(["#2"]);
    app!.dispose();
    expect(calls[1].signal.aborted).toBe(true);
  });
});

it("page numbers keep the same amount of places", () => {
  expect(pageSlots(1, 3)).toEqual([1, 2, 3]);
  expect(pageSlots(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(pageSlots(1, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
  expect(pageSlots(4, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
  expect(pageSlots(5, 20)).toEqual([1, "gap", 4, 5, 6, "gap", 20]);
  expect(pageSlots(17, 20)).toEqual([1, "gap", 16, 17, 18, 19, 20]);
  expect(pageSlots(20, 20)).toEqual([1, "gap", 16, 17, 18, 19, 20]);
  for (const siblings of [0, 1, 2]) for (let p = 1; p <= 20; p++) {
    const slots = pageSlots(p, 20, siblings);
    expect([slots.length, slots.includes(p)]).toEqual([siblings * 2 + 5, true]);
  }
});

const pageLabels = {
  navigation: "Pages", first: "First", previous: "Previous", next: "Next", last: "Last", pageSize: "Rows",
  page: (n: number) => `Page ${n}`, position: (n: number, of: number) => `Page ${n} of ${of}`, range: (a: number, b: number, of: number) => `${a}-${b} of ${of}`,
};

describe("Pagination", () => {
  const byLabel = (root: ParentNode, label: string) => root.querySelector<HTMLElement>(`[aria-label="${label}"]`)!;

  it("works with callbacks, and keeps the focus on the last page", () => {
    const now = mutableStateOf(2);
    const onPageSizeChange = vi.fn();
    const App = () => Pagination({ page: now.value, pageSize: 10, totalItems: 25, labels: pageLabels, onPageChange: (n) => (now.value = n), pageSizes: [10, 20], onPageSizeChange });
    show(App);
    expect([byLabel(box, "Page 2").getAttribute("aria-current"), box.textContent]).toEqual(["page", expect.stringContaining("11-20 of 25")]);
    const next = byLabel(box, "Next");
    next.focus();
    next.click();
    flushSync();
    expect([now.value, document.activeElement, next.getAttribute("aria-disabled"), next.hasAttribute("disabled")]).toEqual([3, next, "true", false]);
    next.click();
    expect([now.value, box.textContent]).toEqual([3, expect.stringContaining("21-25 of 25")]);
    const select = $<HTMLSelectElement>("select");
    expect(box.querySelector(`label[for="${select.id}"]`)!.textContent).toBe("Rows");
    select.value = "20";
    select.dispatchEvent(new Event("change"));
    expect(onPageSizeChange).toHaveBeenCalledWith(20);
  });

  it("survives a page that does not exist and an empty list", () => {
    const html = (p: Partial<PaginationProps>) => renderToString(() => Pagination({ page: 9, pageSize: 10, totalItems: 0, labels: pageLabels, ...p })).html;
    expect(html({})).toContain("Page 1 of 1");
    expect(html({ totalItems: 30 })).toContain("Page 3 of 3");
  });

  describe("in the address", () => {
    let seen!: PaginationState;
    const App = () => {
      seen = rememberPagination({ pageSizes: [10, 20, 50], defaultPageSize: 20, defaultSort: { column: "date", descending: true }, sortColumns: ["date", "price"] });
      Table({
        caption: "Listings", columns: [{ header: "Id", cell: (r: Item) => r.id }], rows: items(1), rowKey: (r) => r.id,
        pagination: { ...seen, totalItems: 500, labels: pageLabels },
      });
    };
    const at = (url: string) => {
      const screen = renderWithRouter(App, { url });
      flushSync();
      return screen;
    };
    const values = () => [seen.page, seen.pageSize, seen.sort && `${seen.sort.descending ? "-" : ""}${seen.sort.column}`];

    it("reads and checks the values", () => {
      for (const [url, expected] of [
        ["/list", [1, 20, "-date"]], ["/list?page=3&size=50&sort=price", [3, 50, "price"]],
        ["/list?page=-1&size=9999&sort=password", [1, 20, "-date"]], ["/list?page=x", [1, 20, "-date"]],
      ] as const) {
        const screen = at(url);
        expect(values()).toEqual(expected);
        screen.dispose();
      }
    });

    it("makes real links that keep the rest of the address", async () => {
      const screen = at("/list?q=lamp&page=2");
      const link = (label: string) => byLabel(screen.container, label);
      expect([link("Page 3").localName, link("Page 3").getAttribute("href"), link("First").getAttribute("href")]).toEqual(["a", "/list?q=lamp&page=3", "/list?q=lamp"]);
      link("Page 3").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
      await settle();
      expect([location.search, values()[0], link("Page 3").getAttribute("aria-current")]).toEqual(["?q=lamp&page=3", 3, "page"]);
      const newTab = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, metaKey: true });
      const seenByBrowser = vi.fn((e: Event) => {
        expect(e.defaultPrevented).toBe(false);
        e.preventDefault();
      });
      window.addEventListener("click", seenByBrowser, { once: true });
      link("Page 1").dispatchEvent(newTab);
      expect([seenByBrowser.mock.calls.length, location.search]).toEqual([1, "?q=lamp&page=3"]);
      screen.dispose();
    });

    it("stays at the same row with another size, and starts over with another order", async () => {
      const screen = at("/list?page=4");
      seen.onPageSizeChange(50);
      await settle();
      expect([location.search, values()]).toEqual(["?page=2&size=50", [2, 50, "-date"]]);
      seen.onSortChange({ column: "price", descending: false });
      await settle();
      expect(location.search).toBe("?size=50&sort=price");
      seen.onSortChange({ column: "date", descending: true });
      await settle();
      seen.onPageSizeChange(20);
      await settle();
      expect(location.search).toBe("");
      screen.dispose();
    });
  });
});
