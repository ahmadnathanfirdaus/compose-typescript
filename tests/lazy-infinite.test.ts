import { afterEach, beforeEach, expect, it } from "vitest";
import {
  CompositionLocalProvider, Element, Pager, ScrollState, flushSync, numberedPages, rememberScrollState, renderComposable, type Pager as PagerType,
} from "../src/framework.ts";
import { InfiniteList } from "../src/ui/index.ts";
import { LocalSaveableStateRegistry, SaveableStateRegistry } from "../src/saveable/registry.ts";
import { FakePage } from "../src/lazy/testing.ts";

interface Row { id: number }
let page: FakePage;
beforeEach(() => { page = new FakePage(); });
afterEach(() => page.close());

const settle = async () => {
  for (let i = 0; i < 6; i++) await Promise.resolve();
  flushSync();
};
const labels = { loading: "Loading", failed: "Failed", retry: "Retry", loadMore: "More" };
const create = async (): Promise<PagerType<Row>> => {
  const pager = new Pager<Row>({
    scope: new AbortController().signal, itemKey: (x) => x.id,
    source: numberedPages(async (n, size) => ({ items: Array.from({ length: size }, (_, i) => ({ id: (n - 1) * size + i })), page: n, pageSize: size, totalItems: 500 }), 20),
  });
  await settle();
  return pager;
};
const Cell = (row: Row) => Element("p", { attrs: { "data-h": 50 }, text: `#${row.id}` });

it("a short InfiniteList is left alone, a long one keeps the rows near the screen", async () => {
  const pager = await create();
  page.show(() => InfiniteList({ pager, labels }, (row) => Cell(row)));
  pager.loadMore();
  await settle();
  expect(page.items).toHaveLength(40);
  expect(page.items.every((el) => !el.getAttribute("style"))).toBe(true);
  page.scrollTo(1400);
  const top = page.topOf("#30");
  pager.loadMore();
  await settle();
  expect([page.topOf("#30"), page.blank(), page.listHeight()]).toEqual([top, 0, 3000]);
  expect(page.items.length).toBeLessThan(40);
  expect([page.items[0].getAttribute("aria-setsize"), page.items[0].getAttribute("aria-posinset")]).toEqual(["500", String(Number(page.texts[0].slice(1)) + 1)]);
});

it("the button for more puts the focus on the first new row, also in a long list", async () => {
  const pager = await create();
  for (let i = 0; i < 3; i++) {
    pager.loadMore();
    await settle();
  }
  page.show(() => InfiniteList({ pager, labels, autoLoad: false }, (row) => Cell(row)));
  expect(page.items.length).toBeLessThan(40);
  page.box.querySelector("button")!.click();
  await settle();
  expect(document.activeElement!.textContent).toBe("#80");
});

it("a short list comes back to its place after a reload, although its items arrive later", async () => {
  const registry = new SaveableStateRegistry();
  const visit = (pager: PagerType<Row>) => page.show(() => CompositionLocalProvider([LocalSaveableStateRegistry.provides(registry)], () =>
    InfiniteList({ pager, labels }, (row) => Cell(row))));
  const before = await create();
  visit(before);
  page.scrollTo(230);
  const saved = registry.performSave();
  page.app!.dispose();
  page.scrollTo(0);
  registry.restore(saved);
  const after = create();
  visit(new Pager<Row>({ scope: new AbortController().signal, itemKey: (x) => x.id, source: async () => ({ items: [...(await after).items], nextCursor: null }) }));
  expect(page.position).toBe(0);
  await settle();
  await settle();
  page.frame();
  expect([page.position, page.topOf("#5")]).toEqual([230, 20]);
  // From here on it is left alone again.
  page.scrollTo(100);
  page.frame();
  expect(page.position).toBe(100);
});

it("lazy: false keeps every row", async () => {
  const pager = await create();
  for (let i = 0; i < 3; i++) {
    pager.loadMore();
    await settle();
  }
  page.show(() => InfiniteList({ pager, labels, lazy: false }, (row) => Cell(row)));
  expect(page.items).toHaveLength(80);
});

it("rememberScrollState comes back where it was, also after exported HTML was taken over", () => {
  const registry = new SaveableStateRegistry();
  let state!: ScrollState;
  const visit = (initial: number) => renderComposable(document.createElement("div"), () =>
    CompositionLocalProvider([LocalSaveableStateRegistry.provides(registry)], () => { state = rememberScrollState(initial); }));
  const first = visit(70);
  const saved = registry.performSave();
  expect(Object.values(saved)).toEqual([[[70]]]);
  first.dispose();

  registry.restore(saved);
  registry.gate.close();
  const second = visit(0);
  const same = state;
  expect(state.value).toBe(0);
  registry.gate.open();
  flushSync();
  expect([state === same, state.value]).toEqual([true, 70]);
  state.scrollTo(0);
  expect(registry.performSave()).toEqual({});
  second.dispose();
});
