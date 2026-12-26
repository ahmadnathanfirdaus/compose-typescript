import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Column, DisposableEffect, Link, LocalRouter, createApp, flushSync, lazyComposable, mutableStateOf, rememberNavigationBlocker, rememberQuery, renderComposable,
  type AppOptions, type PageProps, type PageSwap,
} from "../src/framework.ts";
import { Dialog, Text } from "../src/ui/index.ts";
import { notePageRestored } from "../src/saveable/page-position.ts";
import type { Router } from "../src/router/router.ts";
import { applyUpdate, registerModule, setReloadPage } from "../src/runtime/hot.ts";
import { renderWithRouter } from "../src/testing/index.ts";
import { collectListeners, fakeHistory, settle } from "./fake-history.ts";

let forgetListeners: () => void;
let browser: ReturnType<typeof fakeHistory>;
let reload: () => void;
let requests: string[];
let isOnline = true;
const text = () => document.getElementById("app")!.textContent;
const click = (label: string) => [...document.querySelectorAll("a")].find((a) => a.textContent === label)!.click();

beforeEach(() => {
  forgetListeners = collectListeners();
  document.body.innerHTML = '<div id="app"></div>';
  document.head.innerHTML = "";
  sessionStorage.clear();
  browser = fakeHistory("/");
  requests = [];
  isOnline = true;
  reload = vi.fn();
  vi.spyOn(location, "reload").mockImplementation(() => reload());
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    requests.push(`${init?.method ?? "GET"} ${decodeURIComponent(String(url).replace(location.origin, ""))}`);
    if (!isOnline) throw new TypeError("offline");
    if (init?.method === "HEAD") return new Response(null);
    return Response.json({ status: 200, data: `data ${requests.length}` });
  });
});
afterEach(() => {
  forgetListeners();
  browser.restore();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const home = { default: () => { Text("home "); Link({ href: "/other" }, () => Text("go")); } };
const other = { default: () => Text("other page") };
const start = (pages: AppOptions["pages"], url = "/", more: Partial<AppOptions> = {}) => {
  history.replaceState(null, "", url);
  createApp({ pages, ...more });
};
/** A download that is finished by hand. */
const pending = <T>(module: T) => {
  let finish!: () => void;
  const load = vi.fn(() => new Promise<T>((resolve) => { finish = () => resolve(module); }));
  return { load, finish: () => finish() };
};

describe("pages that are downloaded when opened", () => {
  it("only downloads the page that is shown", async () => {
    const second = vi.fn(async () => other);
    start({ "./pages/index.ts": async () => home, "./pages/other.ts": second });
    await settle();
    expect(text()).toBe("home go");
    expect(second).not.toHaveBeenCalled();
    click("go");
    await settle();
    expect(text()).toBe("other page");
    expect(requests).toEqual([]);
  });

  it("keeps the old page until the next one is there", async () => {
    const next = pending(other);
    start({ "./pages/index.ts": home, "./pages/other.ts": next.load });
    click("go");
    await settle();
    expect(text()).toBe("home go");
    next.finish();
    await settle();
    expect(text()).toBe("other page");
  });

  it("asks for data at the same time when the build says there is some, and once the code is there otherwise", async () => {
    const module = { default: ({ data }: PageProps<() => string>) => Text(`with ${data}`), load: true };
    for (const hasLoad of [true, undefined]) {
      requests = [];
      document.body.innerHTML = '<div id="app"></div>';
      const next = pending(module);
      start({ "./pages/index.ts": home, "./pages/other.ts": Object.assign(next.load, { hasLoad }) });
      click("go");
      await settle();
      expect(requests).toHaveLength(hasLoad ? 1 : 0);
      next.finish();
      await settle();
      expect(requests).toHaveLength(1);
      expect(text()).toBe("with data 1");
      forgetListeners();
      forgetListeners = collectListeners();
    }
  });

  it("starts on hover and focus, and uses what it fetched", async () => {
    const load = vi.fn(async () => ({ default: ({ data }: PageProps<() => string>) => Text(`with ${data}`), load: true }));
    start({ "./pages/index.ts": home, "./pages/other.ts": Object.assign(load, { hasLoad: true }) });
    const link = document.querySelector("a")!;
    link.dispatchEvent(new Event("focus"));
    link.dispatchEvent(new Event("pointerenter"));
    await settle();
    expect([load.mock.calls.length, requests.length]).toEqual([1, 1]);
    link.click();
    await settle();
    expect(requests).toHaveLength(1);
    expect(text()).toBe("with data 1");
  });

  it("fetches code of links in view on fast connections, and nothing with data saver", async () => {
    let show = (_links: Element[]) => {};
    vi.stubGlobal("IntersectionObserver", class {
      constructor(private callback: (e: object[], self: unknown) => void) { show = (links) => this.callback(links.map((target) => ({ isIntersecting: true, target })), this); }
      observe() {}
      unobserve() {}
    });
    vi.stubGlobal("requestIdleCallback", (action: () => void) => action());
    const connection = { effectiveType: "4g", saveData: false };
    Object.defineProperty(navigator, "connection", { value: connection, configurable: true });
    try {
      const load = vi.fn(async () => other);
      start({ "./pages/index.ts": home, "./pages/other.ts": Object.assign(load, { hasLoad: true }) });
      show([document.querySelector("a")!]);
      expect(load).toHaveBeenCalledTimes(1);
      expect(requests).toEqual([]);

      connection.saveData = true;
      const saved = vi.fn(async () => other);
      document.body.innerHTML = '<div id="app"></div>';
      start({ "./pages/index.ts": home, "./pages/other.ts": saved });
      document.querySelector("a")!.dispatchEvent(new Event("pointerenter"));
      expect(saved).not.toHaveBeenCalled();
    } finally {
      delete (navigator as { connection?: unknown }).connection;
    }
  });

  it("downloads the 404 page only when it is needed", async () => {
    const missing = vi.fn(async () => ({ default: () => Text("not here") }));
    start({ "./pages/index.ts": async () => home, "./pages/404.ts": missing });
    await settle();
    expect(missing).not.toHaveBeenCalled();
    click("go");
    await settle();
    expect(text()).toBe("not here");
  });
});

describe("a download that fails", () => {
  const broken = () => Promise.reject(new TypeError("Failed to fetch dynamically imported module"));

  it("offline: shows the error screen, and trying again works", async () => {
    const load = vi.fn<() => Promise<unknown>>().mockImplementationOnce(broken).mockResolvedValue(other);
    start({ "./pages/index.ts": home, "./pages/other.ts": load });
    isOnline = false;
    click("go");
    await settle();
    expect(text()).toContain("This page could not be loaded.");
    expect(reload).not.toHaveBeenCalled();
    isOnline = true;
    document.querySelector("button")!.click();
    await settle();
    expect(text()).toBe("other page");
  });

  it("after a deployment: loads the new version once, at the address that was asked for", async () => {
    start({ "./pages/index.ts": home, "./pages/other.ts": broken });
    click("go");
    await settle();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(location.pathname).toBe("/other");
    expect(text()).toBe("home go");

    // The new page has the same problem: no endless reloading.
    document.body.innerHTML = '<div id="app"></div>';
    start({ "./pages/other.ts": broken }, "/other");
    await settle();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(text()).toContain("This page could not be loaded.");
  });

  it("leaves exported HTML alone when its code does not arrive", async () => {
    isOnline = false;
    const failures: unknown[] = [];
    const listen = (error: unknown) => failures.push(error);
    process.on("unhandledRejection", listen);
    const others = process.listeners("unhandledRejection").filter((l) => l !== listen);
    others.forEach((l) => process.off("unhandledRejection", l));
    try {
      document.body.innerHTML = '<div id="app"><p>finished text</p></div><script id="compose-typescript-data" type="application/json">{"url":"/","status":200}</script>';
      start({ "./pages/index.ts": broken });
      await settle();
      expect(text()).toBe("finished text");
      expect(String(failures[0])).toContain("Could not download the page /");
    } finally {
      process.off("unhandledRejection", listen);
      others.forEach((l) => process.on("unhandledRejection", l));
    }
  });
});

describe("redirects and pages made per request", () => {
  it("follows a redirect without leaving the page in the history", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ status: 200, redirect: "/sign-in" }));
    start({ "./pages/index.ts": home, "./pages/other.ts": { ...other, load: true }, "./pages/sign-in.ts": { default: () => Text("sign in") } });
    click("go");
    await settle();
    expect([location.pathname, text(), browser.length]).toEqual(["/sign-in", "sign in", 2]);
  });

  it("takes the query along, because an exported page cannot see it, unless the new address has one", async () => {
    for (const [target, arrived] of [["/sign-in", "/sign-in?from=mail#top"], ["/sign-in?new", "/sign-in?new"]]) {
      vi.stubGlobal("fetch", async () => Response.json({ status: 200, redirect: target }));
      start({ "./pages/index.ts": home, "./pages/other.ts": { ...other, load: true }, "./pages/sign-in.ts": { default: () => Text("sign in") } }, "/other?from=mail#top");
      await settle();
      expect(location.pathname + location.search + location.hash).toBe(arrived);
    }
  });

  it("gives up when pages redirect to each other", async () => {
    vi.stubGlobal("fetch", async (url: string) => Response.json({ status: 200, redirect: decodeURIComponent(url).includes("/other") ? "/more" : "/other" }));
    start({ "./pages/index.ts": home, "./pages/other.ts": { ...other, load: true }, "./pages/more.ts": { ...other, load: true } });
    click("go");
    for (let i = 0; i < 5; i++) await settle();
    expect(text()).toContain("This page could not be loaded.");
  });

  it("fetches new data for another query, and keeps the state of the page", async () => {
    const page = {
      rendering: "server", load: true,
      default: ({ data }: PageProps<() => string>) => { Text(String(data)); Link({ href: "/list?sort=new" }, () => Text("newest")); },
    };
    start({ "./pages/list.ts": page }, "/list?sort=old");
    await settle();
    expect(requests[0]).toContain("/list?sort=old");
    const link = document.querySelector("a");
    click("newest");
    await settle();
    expect(requests[1]).toContain("/list?sort=new");
    expect(text()).toBe("data 2newest");
    expect(document.querySelector("a")).toBe(link);
  });
});

describe("changing pages with a transition", () => {
  let router: Router;
  const swaps: { swap: () => void; direction: string }[] = [];
  const hold: PageSwap = (swap, { direction }) => void swaps.push({ swap, direction });
  const open = async (transition: PageSwap, pages: AppOptions["pages"] = {}) => {
    swaps.length = 0;
    start({ "./pages/index.ts": home, "./pages/other.ts": async () => other, "./pages/404.ts": { default: () => Text("missing") }, ...pages }, "/", {
      layout: (page) => {
        router = LocalRouter.current;
        DisposableEffect(router, () => router.setPageTransition(transition));
        Column({ as: "main" }, () => { Text(`${router.direction.value}: `); page(); });
      },
    });
    await settle();
  };

  it("waits for the code, and swaps with focus, title, and scroll position in place", async () => {
    const next = pending({ ...other, meta: { title: "Other" } });
    await open(hold, { "./pages/other.ts": next.load });
    const scroll = vi.fn();
    vi.stubGlobal("scrollTo", scroll);
    click("go");
    await settle();
    expect(swaps).toHaveLength(0);
    next.finish();
    await settle();
    expect([swaps.length, text()]).toEqual([1, "forward: home go"]);
    scroll.mockClear();
    swaps[0].swap();
    expect([text(), document.title, document.activeElement?.localName]).toEqual(["forward: other page", "Other", "main"]);
    expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    swaps[0].swap();
    expect(scroll).toHaveBeenCalledTimes(1);
  });

  it("tells the direction, together with the page", async () => {
    await open((swap) => swap());
    click("go");
    await settle();
    expect([text(), router.historyPosition]).toEqual(["forward: other page", 1]);
    history.back();
    await settle();
    expect([text(), router.historyPosition]).toEqual(["back: home go", 0]);
    router.navigate("/other", { replace: true });
    await settle();
    expect([text(), router.historyPosition]).toEqual(["replace: other page", 0]);
  });

  it("drops the swap of a navigation that was overtaken", async () => {
    await open(hold);
    click("go");
    await settle();
    router.navigate("/nowhere");
    await settle();
    expect(swaps).toHaveLength(2);
    swaps[0].swap();
    expect(text()).toBe("forward: home go");
    swaps[1].swap();
    expect(text()).toBe("forward: missing");

    router.navigate("/other");
    await settle();
    history.back(); // before the browser got to the swap
    await settle();
    swaps[2].swap();
    expect([location.pathname, text()]).toEqual(["/nowhere", "forward: missing"]);
  });

  it("is not asked while a page is held back", async () => {
    const Held = () => { rememberNavigationBlocker(true); Link({ href: "/other" }, () => Text("go")); };
    await open(hold, { "./pages/index.ts": { default: Held } });
    click("go");
    await settle();
    expect(swaps).toHaveLength(0);
  });

  it("changes the page anyway when the transition fails or forgets to", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await open(() => { throw new Error("no transition"); });
    click("go");
    await settle();
    expect(text()).toBe("forward: other page");
    expect(error).toHaveBeenCalledTimes(1);

    document.body.innerHTML = '<div id="app"></div>';
    await open(() => {});
    click("go");
    await vi.waitFor(() => expect(text()).toBe("forward: other page"), 2000);
  });

  it("shows the error screen when the new page cannot be composed, and goes on from there", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await open((swap) => swap(), { "./pages/other.ts": { default: () => { throw new Error("broken page"); } } });
    click("go");
    await settle();
    expect(text()).toBe("forward: This page could not be loaded.Try again");
    expect(String(error.mock.calls[0][0])).toContain("broken page");
    history.back();
    await settle();
    expect(text()).toBe("back: home go");
  });
});

describe("another query on the same page", () => {
  it("leaves the page alone where a list already found its way back", async () => {
    let finds = true;
    const list = { default: () => { Text("list "); Link({ href: "/other" }, () => Text("go")); DisposableEffect(true, () => { if (finds) notePageRestored(); }); } };
    start({ "./pages/index.ts": list, "./pages/other.ts": other });
    const scroll = vi.fn();
    vi.stubGlobal("scrollTo", scroll);
    for (const calls of [0, 1]) {
      vi.stubGlobal("scrollY", 700);
      click("go");
      await settle();
      expect(text()).toContain("other page");
      scroll.mockClear();
      history.back();
      await settle();
      expect(text()).toContain("list");
      expect(scroll).toHaveBeenCalledTimes(calls);
      finds = false;
    }
    expect(scroll).toHaveBeenCalledWith({ top: 700, behavior: "instant" });
  });

  it("is on the page before the scroll position of its entry comes back", async () => {
    const tabs = { default: () => { Text(`tab ${rememberQuery("tab") ?? 1} `); Link({ href: "/?tab=2" }, () => Text("next")); } };
    start({ "./pages/index.ts": tabs });
    await settle();
    const seen: unknown[] = [];
    vi.stubGlobal("scrollTo", ({ top }: ScrollToOptions) => seen.push([top, text()]));
    vi.stubGlobal("scrollY", 700);
    click("next");
    await settle();
    expect([seen, text()]).toEqual([[], "tab 2 next"]);
    history.back();
    await settle();
    expect(seen).toEqual([[700, "tab 1 next"]]);
  });
});

describe("rememberNavigationBlocker", () => {
  const isDirty = mutableStateOf(true);
  let blocker: ReturnType<typeof rememberNavigationBlocker>;
  const Form = () => {
    blocker = rememberNavigationBlocker(isDirty.value);
    Text(blocker.pending ? `leave for ${new URL(blocker.pending).pathname}? ` : "form ");
    Link({ href: "/other" }, () => Text("go"));
    Link({ href: "/form?tab=two" }, () => Text("tab"));
  };
  const open = async () => {
    isDirty.value = true;
    start({ "./pages/index.ts": { default: () => Link({ href: "/form" }, () => Text("form")) }, "./pages/form.ts": { default: Form }, "./pages/other.ts": other });
    click("form");
    await settle();
  };

  it("holds back links until the person agrees", async () => {
    await open();
    click("go");
    await settle();
    expect([location.pathname, text()]).toEqual(["/form", "leave for /other? gotab"]);
    blocker.stay();
    await settle();
    expect(text()).toBe("form gotab");
    click("go");
    blocker.proceed();
    await settle();
    expect([location.pathname, text()]).toEqual(["/other", "other page"]);
  });

  it("holds back the back button, and goes back after all", async () => {
    await open();
    history.back();
    await settle();
    expect([location.pathname, browser.index, text()]).toEqual(["/form", 1, "leave for /? gotab"]);
    blocker.stay();
    await settle();
    history.back();
    await settle();
    expect(blocker.pending).toContain("/");
    blocker.proceed();
    await settle();
    expect([location.pathname, browser.index, text()]).toEqual(["/", 0, "form"]);
  });

  it("lets tabs of the page through, and everything once the form is saved", async () => {
    await open();
    click("tab");
    await settle();
    expect(location.search).toBe("?tab=two");
    expect(blocker.pending).toBeNull();
    isDirty.value = false;
    click("go"); // in the same moment, before anything was composed again
    await settle();
    expect(text()).toBe("other page");
  });

  it("going back past a dialog asks once, and finds its way back and forth", async () => {
    const asked = vi.fn();
    const form = {
      default: () => {
        blocker = rememberNavigationBlocker(true);
        Dialog({ open: true, onDismissRequest: asked, label: "Form", closeOnBack: true }, () => Text("form"));
      },
    };
    start({ "./pages/index.ts": home, "./pages/other.ts": form });
    click("go");
    await settle();
    expect(browser.index).toBe(2);
    // The back button held down, or two quick presses: past the entry of the dialog and that of the page.
    history.go(-2);
    await settle();
    expect([location.pathname, asked.mock.calls.length, blocker.pending && new URL(blocker.pending).pathname]).toEqual(["/other", 1, "/"]);
    blocker.stay();
    history.back();
    await settle();
    expect([location.pathname, asked.mock.calls.length, blocker.pending]).toEqual(["/other", 2, null]);
    history.go(-2);
    await settle();
    blocker.proceed();
    await settle();
    expect([location.pathname, text()]).toEqual(["/", "home go"]);
  });

  it("asks before closing the tab, only while there is something to lose", async () => {
    await open();
    const close = () => {
      const event = new Event("beforeunload", { cancelable: true });
      dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(close()).toBe(true);
    isDirty.value = false;
    flushSync();
    expect(close()).toBe(false);
  });
});

describe("lazyComposable", () => {
  const show = (content: () => void) => {
    const box = document.createElement("div");
    renderComposable(box, content);
    return box;
  };

  it("shows the placeholder with the same arguments, then the real thing", async () => {
    const part = pending({ default: (p: { name: string }) => Text(`real ${p.name}`) });
    const Part = lazyComposable(part.load, { placeholder: (p) => Text(`wait for ${p.name}`) });
    const box = show(() => Part({ name: "a" }));
    expect(box.textContent).toBe("wait for a");
    part.finish();
    await settle();
    expect(box.textContent).toBe("real a");
    expect(show(() => Part({ name: "b" })).textContent).toBe("real b");
    expect(part.load).toHaveBeenCalledTimes(1);
  });

  it("shows nothing in between after preload()", async () => {
    const Part = lazyComposable(async () => (name: string) => Text(`real ${name}`));
    await Part.preload();
    expect(show(() => Part("a")).textContent).toBe("real a");
  });

  it("a failed preload() says nothing; a failure on the page can be tried again", async () => {
    const load = vi.fn<() => Promise<{ default: () => void }>>()
      .mockRejectedValueOnce(new Error("cut off")).mockRejectedValueOnce(new Error("cut off")).mockResolvedValue({ default: () => Text("real") });
    const Part = lazyComposable(load, { error: (error, retry) => { Text(String(error)); Link({ href: "#", onClick: retry }, () => Text("again")); } });
    await Part.preload();
    const screen = renderWithRouter(() => Part());
    await settle();
    expect(screen.container.textContent).toContain("Could not download a part of this page.");
    screen.container.querySelector("a")!.click();
    await settle();
    expect(screen.container.textContent).toBe("real");
    expect(reload).not.toHaveBeenCalled();
    screen.dispose();
  });
});

describe("hot reload with lazy pages", () => {
  it("replaces the page that is open and the one that was open before", async () => {
    const reloadPage = vi.fn();
    setReloadPage(reloadPage);
    const before = { default: () => { Text("version 1 "); Link({ href: "/other" }, () => Text("go")); } };
    registerModule("lazy-home", "same", { HomePage: before.default });
    start({ "./pages/index.ts": async () => before, "./pages/other.ts": async () => other });
    await settle();
    const after = { default: () => { Text("version 2 "); Link({ href: "/other" }, () => Text("go")); } };
    registerModule("lazy-home", "same", { HomePage: after.default });
    applyUpdate("lazy-home");
    expect(text()).toBe("version 2 go");
    click("go");
    await settle();
    history.back();
    await settle();
    expect(text()).toBe("version 2 go");
    expect(reloadPage).not.toHaveBeenCalled();
  });
});
