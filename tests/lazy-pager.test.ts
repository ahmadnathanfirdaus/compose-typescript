import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  Element, HorizontalPager, PagerState, flushSync, mutableStateOf, rememberPagerState, rememberSaveable, renderComposable, renderToString,
  type Composition,
} from "../src/framework.ts";
import { PagerIndicator } from "../src/ui/index.ts";
import { pageAt } from "../src/lazy/pager-state.ts";

let app: Composition | undefined;
let box: HTMLElement;
let left = 0;
beforeEach(() => {
  left = 0;
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, "scrollLeft", "get").mockImplementation(() => left);
  vi.spyOn(HTMLElement.prototype, "scrollTo").mockImplementation(((o: ScrollToOptions) => {
    if (o.behavior === "smooth") return;
    left = o.left!;
  }) as never);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.replaceChildren();
});
const mount = (content: () => void) => {
  box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
};
const pager = () => box.querySelector<HTMLElement>("[data-k-pager]")!;
const pages = () => [...pager().children].map((el) => el.textContent);
const swipeTo = (at: number) => {
  left = at;
  pager().dispatchEvent(new Event("scroll"));
};

it("counts in pages", () => {
  expect([pageAt(2.25, 5), pageAt(2.75, 5), pageAt(9, 5), pageAt(-1, 5), pageAt(0, 0)]).toEqual([
    { page: 2, fraction: 0.25 }, { page: 3, fraction: -0.25 }, { page: 4, fraction: 0.5 }, { page: 0, fraction: -0.5 }, { page: 0, fraction: 0 },
  ]);
});

it("only composes the pages around the current one, and keeps what they save", () => {
  const state = new PagerState(2, 100);
  const saved = new Map<number, { value: string }>();
  mount(() => HorizontalPager({ state, label: "Pages" }, (page) => {
    const text = rememberSaveable(() => mutableStateOf("-"));
    saved.set(page, text);
    Element("p", { text: `${page}${text.value}` });
  }));
  expect([pages(), left]).toEqual([["1-", "2-", "3-"], 600]);
  saved.get(2)!.value = "!";
  swipeTo(800);
  expect([state.currentPage, state.currentPageOffsetFraction.toFixed(2), state.settledPage, state.isScrollInProgress]).toEqual([3, "-0.33", 2, true]);
  swipeTo(1500);
  vi.advanceTimersByTime(500);
  expect([pages(), state.settledPage, state.isScrollInProgress]).toEqual([["4-", "5-", "6-"], 5, false]);
  expect([...pager().children].map((el) => el.hasAttribute("inert"))).toEqual([true, false, true]);
  state.scrollToPage(2);
  flushSync();
  expect([pages(), left]).toEqual([["1-", "2!", "3-"], 600]);
});

it("exports the first pages without room for the others", () => {
  const { html, css } = renderToString(() => HorizontalPager({ state: new PagerState(0, 10), label: "Pages" }, (page) => Element("p", { text: `page ${page}` })));
  expect([html.includes("page 1"), html.includes("page 2"), html.includes("inert"), css.includes("repeat(10")]).toEqual([true, false, false, false]);
});

it("goes to a page from code and from the keyboard", async () => {
  const state = new PagerState(0, 20);
  mount(() => HorizontalPager({ state, label: "Pages" }, (page) => Element("p", { text: String(page) })));
  let done = false;
  void state.animateScrollToPage(10).then(() => (done = true));
  flushSync();
  // Starts close by, and has the pages on the way ready.
  expect([left, state.targetPage, pages()]).toEqual([2100, 10, ["6", "7", "8", "9", "10", "11"]]);
  swipeTo(3000);
  vi.advanceTimersByTime(500);
  await Promise.resolve();
  expect([done, state.currentPage]).toEqual([true, 10]);
  const press = (key: string) => {
    pager().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    return state.targetPage;
  };
  expect([press("ArrowRight"), press("ArrowRight"), press("ArrowLeft"), press("End"), press("Home")]).toEqual([11, 12, 11, 19, 0]);
});

it("a page that leaves hands the focus to the pager", () => {
  const state = new PagerState(0, 5);
  mount(() => HorizontalPager({ state, label: "Pages" }, (page) => Element("button", { text: String(page) })));
  pager().querySelector("button")!.focus();
  swipeTo(300);
  expect(document.activeElement).toBe(pager());
});

it("finds its page again once the pages have loaded, and stays within them", () => {
  const count = mutableStateOf(0);
  const state = new PagerState(4, 0);
  mount(() => {
    state.setPageCount(count.value);
    HorizontalPager({ state, label: "Pages" }, (page) => Element("p", { text: String(page) }));
  });
  count.value = 9;
  flushSync();
  expect([state.currentPage, left, pages()]).toEqual([4, 1200, ["3", "4", "5"]]);
  count.value = 2;
  flushSync();
  expect([state.currentPage, left, pages()]).toEqual([1, 300, ["0", "1"]]);
});

it("the indicator has a button per page, or words when there are many", () => {
  const count = mutableStateOf(3);
  mount(() => {
    const state = rememberPagerState({ pageCount: count.value, initialPage: 1 });
    PagerIndicator({ state, label: (page, of) => `Page ${page + 1} of ${of}` });
  });
  expect([...box.querySelectorAll("button")].map((b) => [b.getAttribute("aria-label"), b.getAttribute("aria-current")])).toEqual([
    ["Page 1 of 3", null], ["Page 2 of 3", "true"], ["Page 3 of 3", null],
  ]);
  count.value = 30;
  flushSync();
  expect([box.querySelectorAll("button").length, box.textContent]).toEqual([0, "Page 2 of 30"]);
});
