import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  Column, LocalRouter, createApp, derivedStateOf, flushSync, key, listSaver, mapSaver, mutableStateListOf, mutableStateMapOf, mutableStateOf,
  mutableStateSetOf, neverEqualPolicy, remember, rememberQuery, rememberSaveable, rememberSaveableStateHolder, renderComposable, retain,
  type MutableState, type SaveableOptions, type Saver, type SnapshotStateList,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import type { Router } from "../src/router/router.ts";
import { EntryStorage, newEntryId } from "../src/saveable/entry-storage.ts";

type Pages = Record<string, () => void>;

/** A history that copies state like browsers do, and drops the entries ahead when a page is opened. */
const createHistory = () => {
  const real = globalThis.history;
  let entries = [{ url: "/", state: null as unknown }];
  let index = 0;
  const copy = (state: unknown) => structuredClone(state) ?? null;
  const show = () => real.replaceState(null, "", entries[index].url);
  show();
  return {
    scrollRestoration: "auto",
    get state() { return copy(entries[index].state) as any; },
    get length() { return entries.length; },
    pushState(state: unknown, _: string, url: string | URL) {
      entries = [...entries.slice(0, ++index), { url: String(url), state: copy(state) }];
      show();
    },
    replaceState(state: unknown, _: string, url?: string | URL) {
      entries[index] = { url: url ? String(url) : entries[index].url, state: copy(state) };
      show();
    },
    go(steps: number) {
      index += steps;
      show();
      dispatchEvent(new Event("popstate"));
    },
  };
};

const settle = async () => {
  await new Promise((r) => setTimeout(r, 0));
  flushSync();
};
const root = () => document.getElementById("app")!;
const text = () => root().textContent;

/** The router of the running app, taken from its layout. */
let router: Router | undefined;
const withRouter = (page: () => void) => { router = LocalRouter.current; page(); };

let nav: ReturnType<typeof createHistory>;
let listeners: [EventTarget, string, any][];
beforeEach(() => {
  sessionStorage.clear();
  listeners = [];
  vi.stubGlobal("scrollTo", () => {});
  nav = createHistory();
  vi.stubGlobal("history", nav);
  const add = window.addEventListener.bind(window);
  vi.stubGlobal("addEventListener", (type: string, listener: any) => { listeners.push([window, type, listener]); add(type, listener); });
  const addToDocument = document.addEventListener.bind(document);
  vi.spyOn(document, "addEventListener").mockImplementation((type: string, listener: any) => {
    listeners.push([document, type, listener]);
    addToDocument(type, listener);
  });
});
/** The old page is gone after a reload, and so are its listeners. */
const stop = () => {
  for (const [target, type, listener] of listeners.splice(0)) target.removeEventListener(type, listener);
};
afterEach(() => {
  stop();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const start = async (pages: Pages, { html = "", layout }: { html?: string; layout?: (page: () => void) => void } = {}) => {
  document.body.innerHTML = `<div id="app">${html}</div>`;
  const modules = Object.fromEntries(Object.entries(pages).map(([name, page]) => [`./pages/${name}.ts`, { default: page }]));
  createApp({ pages: modules, layout, rendering: html ? "pages" : "app" });
  await settle();
};
const reload = async (...args: Parameters<typeof start>) => {
  dispatchEvent(new Event("pagehide"));
  stop();
  await start(...args);
};
const open = async (url: string, replace = false) => {
  await router!.navigate(url, { replace });
  await settle();
};
const go = async (steps: number) => {
  nav.go(steps);
  await settle();
};


describe("rememberSaveable per history entry", () => {
  let draft!: MutableState<string>;
  const pages: Pages = {
    index: () => { draft = rememberSaveable(() => mutableStateOf("")); Text(`draft:${draft.value}`); },
    other: () => Text("lain"),
  };
  const app = { layout: withRouter };

  it("survives a reload, back, and forward, while a new visit starts clean", async () => {
    await start(pages, app);
    draft.value = "hello";
    flushSync();
    await reload(pages, app);
    expect(text()).toBe("draft:hello");

    await open("/other");
    expect(text()).toBe("lain");
    await open("/");
    expect(text()).toBe("draft:");
    draft.value = "second";
    await go(-1);
    await go(-1);
    expect(text()).toBe("draft:hello");
    await go(1);
    await go(1);
    expect(text()).toBe("draft:second");
    await reload(pages, app);
    expect(text()).toBe("draft:second");
  });

  it("saves when a phone puts the page in the background", async () => {
    await start(pages, app);
    draft.value = "x";
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    stop();
    await start(pages, app);
    expect(text()).toBe("draft:x");
  });

  it("starts clean when the address was replaced by another page and back", async () => {
    await start(pages, app);
    draft.value = "x";
    await open("/other", true);
    await open("/", true);
    expect(text()).toBe("draft:");
    expect(Object.keys(sessionStorage)).toEqual([]);
  });

  it("does not read values of another build", async () => {
    const script = document.createElement("script");
    script.type = "module";
    script.setAttribute("src", "/assets/index-a.js");
    script.textContent = "";
    vi.spyOn(document, "querySelectorAll").mockImplementation(() => [script] as any);
    await start(pages, app);
    draft.value = "x";
    script.setAttribute("src", "/assets/index-b.js");
    await reload(pages, app);
    expect(text()).toBe("draft:");
  });

  it("keeps working in memory when the browser refuses storage", async () => {
    vi.stubGlobal("sessionStorage", { getItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } });
    await start(pages, app);
    draft.value = "x";
    await open("/other");
    await go(-1);
    expect(text()).toBe("draft:x");
  });

  it("stays put when only the query changes", async () => {
    const page = () => { void rememberQuery("tab"); pages.index(); };
    await start({ index: page, other: pages.other }, app);
    draft.value = "a";
    await open("/?tab=2");
    expect(text()).toBe("draft:a");
    draft.value = "b";
    await open("/other");
    await go(-1);
    expect(text()).toBe("draft:b");
    await go(-1);
    expect(text()).toBe("draft:b");
  });
});

describe("what can be saved", () => {
  class Filter {
    constructor(readonly min: number, readonly tags: string[]) {}
  }
  const filterSaver = mapSaver({ save: (f: Filter) => ({ min: f.min, tags: f.tags }), restore: (s) => new Filter(s.min, s.tags) });
  const pairSaver = listSaver({ save: (d: Date) => [d.getTime()], restore: ([time]) => new Date(time) });

  it("restores JSON, state, collections, and custom savers at their own place", async () => {
    let page!: ReturnType<typeof create>;
    const create = () => ({
      plain: rememberSaveable(() => ({ n: Math.random() })),
      nothing: rememberSaveable(() => mutableStateOf<string | undefined>("here")),
      list: rememberSaveable(() => mutableStateListOf(1)),
      map: rememberSaveable(() => mutableStateMapOf(["a", 1])),
      set: rememberSaveable(() => mutableStateSetOf(1)),
      nested: rememberSaveable(() => mutableStateOf(mutableStateListOf("x"))),
      filter: rememberSaveable(() => new Filter(Math.random(), ["a"]), { saver: filterSaver }),
      date: rememberSaveable(() => mutableStateOf(new Date(1)), { stateSaver: pairSaver }),
      named: rememberSaveable(() => mutableStateOf(1), { key: "name" }),
    });
    const Page = () => { page = create(); };
    await start({ index: Page });
    const before = page;
    page.nothing.value = undefined;
    page.list.push(2);
    page.map.set("b", 2);
    page.set.add(2);
    page.nested.value.push("y");
    page.date.value = new Date(99);
    page.named.value = 5;
    await reload({ index: Page });
    expect(page).not.toBe(before);
    expect(page.plain).toEqual(before.plain);
    expect(page.nothing.value).toBeUndefined();
    expect([[...page.list], [...page.map], [...page.set], [...page.nested.value]]).toEqual([[1, 2], [["a", 1], ["b", 2]], [1, 2], ["x", "y"]]);
    expect(page.filter).toEqual(before.filter);
    expect(page.filter).toBeInstanceOf(Filter);
    expect([page.date.value.getTime(), page.named.value]).toEqual([99, 5]);
    expectTypeOf(page.list).toEqualTypeOf<SnapshotStateList<number>>();
    expectTypeOf<SaveableOptions<Filter>["saver"]>().toEqualTypeOf<Saver<Filter, any> | undefined>();
  });

  it("keeps rows apart, with and without key()", async () => {
    let rows: MutableState<number>[] = [];
    const Row = () => { rows.push(rememberSaveable(() => mutableStateOf(0))); };
    let order = [1, 2];
    const Page = () => {
      rows = [];
      for (const id of order) key(id, () => Row());
      for (let i = 0; i < 2; i++) Row();
    };
    await start({ index: Page });
    rows.forEach((row, i) => { row.value = i + 1; });
    order = [2, 1];
    await reload({ index: Page });
    expect(rows.map((r) => r.value)).toEqual([2, 1, 3, 4]);
  });

  it("starts over when an input changes, and keeps the policy of the state", async () => {
    const user = mutableStateOf("a");
    let state!: MutableState<string>;
    let reads = 0;
    const Page = () => {
      const id = user.value;
      state = rememberSaveable(id, () => mutableStateOf(`start ${id}`, neverEqualPolicy()));
      reads++;
      Text(state.value);
    };
    await start({ index: Page });
    state.value = "changed";
    user.value = "b";
    flushSync();
    expect(text()).toBe("start b");
    state.value = "save";
    await reload({ index: Page });
    expect(text()).toBe("save");
    reads = 0;
    state.value = "save";
    flushSync();
    expect(reads).toBe(1);
  });

  it("explains what cannot be saved in dev, and skips it in production", async () => {
    const bad = () => { rememberSaveable(() => mutableStateOf({ when: new Date(0) })); };
    const box = document.createElement("div");
    expect(() => renderComposable(box, bad)).toThrow(/"state\.value\.when" is Date.*saver/);
    expect(() => renderComposable(box, () => { rememberSaveable(() => () => {}); })).toThrow(/is a function/);

    let good!: MutableState<number>;
    let later!: MutableState<unknown>;
    const Page = () => {
      good = rememberSaveable(() => mutableStateOf(1));
      later = rememberSaveable(() => mutableStateOf<unknown>("start"));
    };
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await start({ index: Page });
    good.value = 2;
    later.value = Number.NaN;
    await reload({ index: Page });
    expect([good.value, later.value]).toEqual([2, "start"]);
    expect(log.mock.calls[0][0]).toMatch(/is NaN/);

    log.mockClear();
    vi.stubEnv("DEV", false);
    later.value = new Map();
    await reload({ index: () => { bad(); Page(); } });
    expect(log).not.toHaveBeenCalled();
  });

  it("works like remember outside createApp()", () => {
    const box = document.createElement("div");
    const n = mutableStateOf(0);
    const init = vi.fn(() => mutableStateOf("x"));
    renderComposable(box, () => { Text(n.value + rememberSaveable(init).value); });
    n.value = 1;
    flushSync();
    expect([box.textContent, init.mock.calls.length]).toEqual(["1x", 1]);
  });
});

describe("hydration", () => {
  it("takes over the exported HTML first and shows saved values right after", async () => {
    let count!: MutableState<number>;
    let size = 0;
    const seen: (string | null)[] = [];
    const Page = () => {
      count = rememberSaveable(() => mutableStateOf(0));
      const plain = rememberSaveable(() => ({ n: count.value }));
      // Holds on to the first state object, as lambdas and effects do.
      const double = remember(() => derivedStateOf(() => count.value * 2));
      seen.push(`${count.value}`);
      Text(`${count.value} ${double.value} ${plain.n}`);
    };
    await start({ index: Page });
    const html = root().innerHTML;
    count.value = 4;
    flushSync();
    seen.length = 0;
    const observer = new MutationObserver((records) => { size += records.length; });
    dispatchEvent(new Event("pagehide"));
    stop();
    document.body.innerHTML = `<div id="app">${html}</div>`;
    const span = root().querySelector("span")!;
    observer.observe(root(), { childList: true });
    createApp({ pages: { "./pages/index.ts": { default: Page } } });
    expect(seen).toEqual(["0", "4"]);
    expect(text()).toBe("4 8 0");
    expect(root().querySelector("span")).toBe(span);
    await settle();
    expect(size).toBe(0);
    observer.disconnect();
  });

  it("also reaches content kept by a state holder", async () => {
    let tab!: MutableState<string>;
    let note!: MutableState<string>;
    const Panel = () => { note = rememberSaveable(() => mutableStateOf("")); Text(`${tab.value}:${note.value}`); };
    const Page = () => {
      tab = rememberSaveable(() => mutableStateOf("a"));
      const holder = rememberSaveableStateHolder();
      holder.SaveableStateProvider(tab.value, () => Panel());
    };
    await start({ index: Page });
    const html = root().innerHTML;
    note.value = "content a";
    tab.value = "b";
    flushSync();
    note.value = "content b";
    await reload({ index: Page }, { html });
    expect(text()).toBe("b:content b");
    tab.value = "a";
    flushSync();
    expect(text()).toBe("a:content a");
  });
});

describe("rememberSaveableStateHolder", () => {
  it("brings back content that was taken away, until its state is removed", () => {
    const box = document.createElement("div");
    const tab = mutableStateOf<string | number>("a");
    let note!: MutableState<string>;
    let holder!: ReturnType<typeof rememberSaveableStateHolder>;
    const Panel = () => { note = rememberSaveable(() => mutableStateOf("-")); Text(note.value); };
    const app = renderComposable(box, () => {
      holder = rememberSaveableStateHolder();
      Column(() => holder.SaveableStateProvider(tab.value, () => Panel()));
    });
    const to = (next: string | number) => { tab.value = next; flushSync(); return box.textContent; };
    note.value = "one";
    expect([to("b"), to("a")]).toEqual(["-", "one"]);
    holder.removeState("a");
    expect([to("b"), to("a")]).toEqual(["-", "-"]);
    note.value = "two";
    to("b");
    holder.removeState("a");
    expect(to("a")).toBe("-");
    app.dispose();
  });
});

describe("retain", () => {
  const setup = () => {
    const released: string[] = [];
    let made = 0;
    let visible!: MutableState<boolean>;
    let value: { name: string } | undefined;
    const pageOf = (page: string) => () => {
      visible = remember(() => mutableStateOf(true));
      value = visible.value ? retain(() => ({ name: `${page}${++made}` }), { onRelease: (v) => released.push(v.name) }) : undefined;
      Text(page);
    };
    return { pages: { index: pageOf("a"), b: pageOf("b"), c: pageOf("c") }, released, value: () => value, hide: () => { visible.value = false; flushSync(); } };
  };
  const app = { layout: withRouter };

  it("gives back the same object on back and forward, also when it cannot be JSON", async () => {
    const t = setup();
    await start(t.pages, app);
    const a = t.value();
    await open("/b");
    const b = t.value();
    await go(-1);
    expect(t.value()).toBe(a);
    await go(1);
    expect(t.value()).toBe(b);
    expect(t.released).toEqual([]);
  });

  it("starts fresh on a new visit and after a reload", async () => {
    const t = setup();
    await start(t.pages, app);
    await open("/b");
    await open("/");
    expect(t.value()!.name).toBe("a3");
    await reload(t.pages, app);
    expect(t.value()!.name).toBe("a4");
  });

  it("releases what can no longer be reached", async () => {
    const t = setup();
    await start(t.pages, app); // a1
    await open("/b"); // b2
    await open("/c"); // c3
    await go(-2);
    expect(t.released).toEqual([]);
    await open("/b"); // opens b4 from a1, so b2 and c3 are gone
    expect(t.released.sort()).toEqual(["b2", "c3"]);
    await open("/c", true); // c5 takes the place of b4
    expect(t.released).toEqual(["b2", "c3", "b4"]);
    t.hide();
    expect(t.released).toEqual(["b2", "c3", "b4", "c5"]);
    await go(-1);
    expect(t.value()!.name).toBe("a1");
  });

  it("releases a value nobody asked for during a whole visit", async () => {
    let wanted = true;
    const released = vi.fn();
    const Page = () => { if (wanted) retain(() => 1, { onRelease: released }); };
    await start({ index: Page, other: () => {} }, app);
    await open("/other");
    wanted = false;
    await go(-1);
    expect(released).not.toHaveBeenCalled();
    await go(1);
    expect(released).toHaveBeenCalledTimes(1);
  });

  it("recalculates with its keys and works like remember outside createApp()", () => {
    const id = mutableStateOf(1);
    const released: number[] = [];
    const seen: number[] = [];
    const app = renderComposable(document.createElement("div"), () => {
      const n = id.value;
      seen.push(retain(n, () => n * 10, { onRelease: (v) => released.push(v) }));
    });
    id.value = 2;
    flushSync();
    app.dispose();
    expect([seen, released]).toEqual([[10, 20], [10, 20]]);
  });
});

describe("entry storage", () => {
  it("drops the oldest pages when there are many or the browser is full", () => {
    const storage = new EntryStorage("");
    const ids = Array.from({ length: 60 }, (_, i) => `${String(i).padStart(3, "0")}`);
    for (const id of ids) storage.write(id, { k: [[id]] });
    expect(Object.keys(sessionStorage)).toHaveLength(50);
    expect([storage.read("000"), storage.read("059")]).toEqual([{}, { k: [["059"]] }]);

    let failures = 3;
    const full = Object.create({
      getItem(this: any, k: string) { return this[k] ?? null; },
      removeItem(this: any, k: string) { delete this[k]; },
      setItem(this: any, k: string, v: string) {
        if (failures-- > 0) throw new DOMException("full", "QuotaExceededError");
        this[k] = v;
      },
    });
    vi.stubGlobal("sessionStorage", Object.assign(full, { ...sessionStorage, theme: "dark" }));
    storage.write("999", { k: [[1]] });
    expect(storage.read("999")).toEqual({ k: [[1]] });
    expect(Object.keys(full)).toHaveLength(48);
    expect(full.theme).toBe("dark");
  });

  it("refuses very large pages and gives ids that sort by time", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const storage = new EntryStorage("");
    storage.write("a", { k: [["x".repeat(1_100_000)]] });
    expect([storage.read("a"), log.mock.calls[0][0]]).toEqual([{}, expect.stringMatching(/above the limit/)]);
    const early = newEntryId();
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 5000);
    expect(early < newEntryId()).toBe(true);
  });
});
