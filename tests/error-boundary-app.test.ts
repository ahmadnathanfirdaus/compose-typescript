import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import {
  Column, DisposableEffect, ErrorBoundary, LaunchedEffect, Link, createApp, flushSync, mutableStateOf, remember,
  type AppOptions, type Content, type ErrorReport,
} from "../src/framework.ts";
import { Button, Text } from "../src/ui/index.ts";
import { activeCompositions } from "../src/runtime/composer.ts";
import { applyUpdate, registerModule, setReloadPage } from "../src/runtime/hot.ts";
import { collectListeners, fakeHistory, settle } from "./fake-history.ts";

let forgetListeners: () => void;
let browser: ReturnType<typeof fakeHistory>;
let written: MockInstance;
let heard: ErrorReport[];
let answer: () => unknown;
const text = () => document.getElementById("app")!.textContent;
const click = (label: string) => [...document.querySelectorAll<HTMLElement>("a, button")].find((a) => a.textContent === label)!.click();
const onError = (_error: unknown, report: ErrorReport) => void heard.push(report);
const summary = () => heard.map((r) => [(r.error as Error).message, r.during, r.isHandled]);

beforeEach(() => {
  forgetListeners = collectListeners();
  document.body.innerHTML = '<div id="app"></div>';
  document.head.innerHTML = "";
  browser = fakeHistory("/");
  heard = [];
  answer = () => ({ status: 200, data: "data" });
  written = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("fetch", async () => Response.json(answer()));
});
afterEach(() => {
  for (const composition of activeCompositions()) composition.dispose();
  forgetListeners();
  browser.restore();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const Likes = () => {
  const likes = remember(() => mutableStateOf(0));
  Button({ onClick: () => likes.value++ }, () => Text(`likes ${likes.value}`));
};
const layout = (page: Content) => { Likes(); Link({ href: "/" }, () => Text("home")); Link({ href: "/other" }, () => Text("other")); Column({ as: "main" }, page); };
const other = { default: () => Text("other page") };
const main = () => document.querySelector("main")?.textContent;
const start = (pages: AppOptions["pages"], more: Partial<AppOptions> = {}) => {
  createApp({ pages: { "./pages/other.ts": other, ...pages }, layout, onError, ...more });
};
const DEFAULT = "This page could not be loaded.Try again";

describe("a page that cannot be composed", () => {
  it("shows the error screen inside the layout from the start, and the app goes on", async () => {
    start({ "./pages/index.ts": { default: () => { throw new Error("page"); } } });
    expect(main()).toBe(DEFAULT);
    click("likes 0");
    flushSync();
    expect(text()).toContain("likes 1");
    expect(summary()).toEqual([["page", "compose", true]]);
    expect(written.mock.calls.map(([e]) => e.message)).toEqual(["page"]);
    click("other");
    await settle();
    expect(main()).toBe("other page");
    expect(text()).toContain("likes 1");
  });

  it("after a click too, and trying again brings it back", async () => {
    const fails = mutableStateOf(false);
    const Page = () => { if (fails.value) throw new Error("click"); Button({ onClick: () => (fails.value = true) }, () => Text("break")); };
    start({ "./pages/index.ts": { default: Page } });
    click("break");
    flushSync();
    expect(main()).toBe(DEFAULT);
    fails.value = false;
    click("Try again");
    await settle();
    expect(main()).toBe("break");
    expect(heard).toHaveLength(1);
  });

  it("fetches its data again when tried again", async () => {
    answer = () => ({ status: 200, data: null });
    const page = { default: ({ data }: { data: { name: string } }) => Text(data.name), load: true };
    start({ "./pages/index.ts": page });
    await settle();
    expect(main()).toBe(DEFAULT);
    answer = () => ({ status: 200, data: { name: "Ani" } });
    click("Try again");
    await settle();
    expect(main()).toBe("Ani");
  });

  it("uses the error screen of the app", () => {
    start({ "./pages/index.ts": { default: () => { throw new Error("page"); } } }, { error: (error) => Text(`own: ${(error as Error).message}`) });
    expect(main()).toBe("own: page");
  });

  it("a page keeps an effect that fails, and the app is started completely", async () => {
    vi.stubGlobal("reportError", undefined);
    const Page = () => { DisposableEffect(1, () => { throw new Error("effect"); }); Text("page"); };
    start({ "./pages/index.ts": { default: Page } });
    expect([main(), summary()]).toEqual(["page", [["effect", "effect", false]]]);
    expect(written).toHaveBeenCalledTimes(1);
    click("other");
    await settle();
    history.back();
    await settle();
    expect(main()).toBe("page");
    expect(heard).toHaveLength(2);
  });

  it("errors that nobody caught go to the window where the browser can do that", () => {
    const raise = vi.fn();
    vi.stubGlobal("reportError", raise);
    start({ "./pages/index.ts": { default: () => { DisposableEffect(1, () => { throw new Error("effect"); }); } } });
    expect([raise.mock.calls.length, written.mock.calls.length]).toEqual([1, 0]);
  });
});

describe("a layout that cannot be composed", () => {
  const pages = { "./pages/index.ts": { default: () => Text("page") } };

  it("leaves the error screen alone on the page, and comes back", async () => {
    const fails = mutableStateOf(true);
    start(pages, { layout: (page) => { if (fails.value) throw new Error("layout"); layout(page); } });
    expect(text()).toBe(DEFAULT);
    fails.value = false;
    click("Try again");
    await settle();
    expect(main()).toBe("page");
  });

  it("falls back to the default screen when that of the app fails too", () => {
    const error = () => { throw new Error("screen"); };
    start({ "./pages/index.ts": { default: () => { throw new Error("page"); } } }, { error });
    expect(text()).toBe(DEFAULT);
    expect(summary()).toEqual([["page", "compose", true], ["screen", "compose", true], ["screen", "compose", true]]);
  });
});

describe("onError", () => {
  it("hears about data that does not arrive, once", async () => {
    vi.stubGlobal("fetch", async () => { throw new TypeError("offline"); });
    start({ "./pages/index.ts": { default: () => Text("home") }, "./pages/other.ts": { ...other, load: true } });
    click("other");
    await settle();
    expect(main()).toBe(DEFAULT);
    expect(summary()).toEqual([["offline", "load", true]]);
    expect(written).toHaveBeenCalledTimes(1);
  });

  it("belongs to the app that was made last", () => {
    const old = vi.fn();
    const pages = { "./pages/index.ts": { default: () => { throw new Error("x"); } } };
    start({}, { onError: old });
    document.body.innerHTML = '<div id="app"></div>';
    start(pages);
    expect([old.mock.calls.length, heard.length]).toEqual([0, 1]);
  });

  it("an explicit boundary in a page comes first", async () => {
    const Page = () => ErrorBoundary({ fallback: () => Text("part") }, () => { LaunchedEffect(1, async () => { throw new Error("late"); }); Text("content"); });
    start({ "./pages/index.ts": { default: Page } });
    await settle();
    expect(main()).toBe("part");
    expect(summary()).toEqual([["late", "effect", true]]);
  });
});

describe("on the server", () => {
  const serverApp = (pages: AppOptions["pages"], more: Partial<AppOptions> = {}) => {
    const { document } = globalThis;
    // @ts-expect-error createApp treats a missing document as the server
    delete globalThis.document;
    try {
      return createApp({ pages, layout, onError, ...more });
    } finally {
      globalThis.document = document;
    }
  };
  const files = { template: '<html><head></head><body><div id="app"></div></body></html>', pages: {}, texts: {}, lazy: {} };
  const broken = () => { throw new Error("private"); };
  const Part = () => { Text("before "); ErrorBoundary({ fallback: () => Text("part") }, () => broken()); };

  it("a page that cannot be composed fails the export, and its boundaries do not", async () => {
    const app = serverApp({ "./pages/index.ts": { default: broken }, "./pages/part.ts": { default: Part } });
    await expect(app.renderPage("/", { status: 200 })).rejects.toThrow("private");
    const lines: unknown[] = [];
    app.setErrorLog((error) => lines.push((error as Error).message));
    try {
      expect((await app.renderPage("/part", { status: 200 })).html).toContain("part</span></main>");
    } finally {
      app.setErrorLog((error) => console.error(error));
    }
    expect([lines, written.mock.calls]).toEqual([["private"], []]);
  });

  it("requests: tells onError of the app and the one for the log, with the moment", async () => {
    const load = () => { throw new Error("load"); };
    const app = serverApp({
      "./pages/index.ts": { default: broken, rendering: "server" }, "./pages/data.ts": { default: Part, load, rendering: "server" },
      "./pages/part.ts": { default: Part, rendering: "server" },
    });
    const logged: unknown[] = [];
    const ask = async (path: string) => {
      const response = await app.handle(new Request(`https://x.test${path}`), files, (error) => logged.push((error as Error).message));
      return [response.status, (await response.text()).includes("This page could not be loaded.")];
    };
    expect(await ask("/")).toEqual([500, true]);
    expect(await ask("/data")).toEqual([500, true]);
    expect(await ask("/part")).toEqual([200, false]);
    expect(summary()).toEqual([["private", "compose", true], ["load", "load", true], ["private", "compose", true]]);
    expect([logged, written.mock.calls.length]).toEqual([["private", "load"], 1]);
  });

  it("the error screen in finished HTML is taken over without trouble", async () => {
    const app = serverApp({ "./pages/index.ts": { default: Part } });
    const { html } = await app.renderPage("/", { status: 200 });
    document.body.innerHTML = `<div id="app">${html}</div>`;
    const link = document.querySelector("a");
    const isFixed = { "./pages/index.ts": { default: () => { Text("before "); ErrorBoundary({ fallback: () => Text("part") }, () => Text("content")); } } };
    start(isFixed);
    expect(main()).toBe("before content");
    expect(document.querySelector("a")).toBe(link);
    expect(document.querySelector("template")).toBeNull();
  });
});

describe("hot reload", () => {
  it("shows the content again once the code is fixed, without a new page", () => {
    const reload = vi.fn();
    setReloadPage(reload);
    const Old = () => { throw new Error("typo"); };
    const Page = () => { Text("page "); Old(); };
    registerModule("broken-part", "s", { Part: Old });
    start({ "./pages/index.ts": { default: Page } });
    click("likes 0");
    expect(main()).toBe(DEFAULT);
    const edit = (Part: () => void) => { registerModule("broken-part", "s", { Part }); applyUpdate("broken-part"); };
    edit(() => { throw new Error("another"); });
    expect([main(), heard.length]).toEqual([DEFAULT, 2]);
    edit(() => Text("fixed"));
    expect(main()).toBe("page fixed");
    expect(text()).toContain("likes 1");
    expect(reload).not.toHaveBeenCalled();
  });
});
