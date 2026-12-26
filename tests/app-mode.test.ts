import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Link, OnVisible, createApp, flushSync, mutableStateOf, rememberQuery, rememberRoute, renderComposable } from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import { createHttpClient, createRealtimeClient } from "../src/network/index.ts";
import { renderWithRouter } from "../src/testing/index.ts";

afterEach(() => vi.unstubAllGlobals());

describe("app rendering", () => {
  const options = {
    rendering: "app" as const,
    site: { name: "A<b" },
    pages: {
      "./pages/index.ts": { default: () => Text("home") },
      "./pages/search.ts": { default: () => Text(`search ${rememberQuery("q")}`) },
      "./pages/[username].ts": { default: () => Text(`profile ${rememberRoute().params.username}`) },
    },
  };

  it("exports an empty shell with an escaped title", () => {
    const doc = globalThis.document;
    // @ts-expect-error createApp treats a missing document as the server
    delete globalThis.document;
    try {
      const shell = createApp(options).renderShell()!;
      expect(shell.html).toBe("");
      expect(shell.head).toContain("<title>A&lt;b</title>");
      expect(createApp({ pages: options.pages }).renderShell()).toBeNull();
    } finally {
      globalThis.document = doc;
    }
  });

  it("opens dynamic routes directly and follows the query string", async () => {
    vi.stubGlobal("scrollTo", () => {});
    document.body.innerHTML = '<div id="app"></div>';
    history.replaceState(null, "", "/budi");
    createApp(options);
    expect(document.getElementById("app")!.textContent).toBe("profile budi");
    for (const [url, text] of [["/search?q=one", "search one"], ["/search?q=two", "search two"]]) {
      history.pushState(null, "", url);
      dispatchEvent(new Event("popstate"));
      await Promise.resolve();
      flushSync();
      expect(document.getElementById("app")!.textContent).toBe(text);
    }
  });
});

describe("links and queries", () => {
  it("marks the current tab and only scrolls when the page changes", () => {
    const scroll = vi.fn();
    vi.stubGlobal("scrollTo", scroll);
    const screen = renderWithRouter(() => {
      Link({ href: "/budi" }, () => Text("profile"));
      Link({ href: "/budi?tab=photo" }, () => Text("photo"));
      Link({ href: "/budi?tab=friends" }, () => Text("friends"));
    }, { url: "/budi?tab=photo" });
    const current = () => [...screen.container.querySelectorAll("[aria-current]")].map((a) => a.textContent);
    expect(current()).toEqual(["profile", "photo"]);
    screen.container.querySelectorAll("a")[2].click();
    flushSync();
    expect(current()).toEqual(["profile", "friends"]);
    expect(scroll).not.toHaveBeenCalled();
    const entries = history.length;
    screen.container.querySelectorAll("a")[2].click();
    expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(history.length).toBe(entries);
    screen.dispose();
  });
});

describe("OnVisible", () => {
  it("fires once per watched value", () => {
    let trigger = () => {};
    vi.stubGlobal("IntersectionObserver", class {
      active = true;
      constructor(callback: (e: object[]) => void) { trigger = () => this.active && callback([{ isIntersecting: true }]); }
      observe() {}
      disconnect() { this.active = false; }
    });
    const cursor = mutableStateOf(1);
    const load = vi.fn();
    const app = renderComposable(document.createElement("div"), () => OnVisible({ watch: cursor.value }, load));
    trigger(); trigger();
    expect(load).toHaveBeenCalledTimes(1);
    cursor.value = 2;
    flushSync();
    trigger();
    expect(load).toHaveBeenCalledTimes(2);
    app.dispose();
  });
});

describe("network", () => {
  it("uploads forms without forcing a content type", async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json({}));
    const form = new FormData();
    await createHttpClient({ baseUrl: "http://a.test", fetch }).post("/files", form);
    expect(fetch.mock.calls[0][1].body).toBe(form);
    expect(fetch.mock.calls[0][1].headers).not.toHaveProperty("Content-Type");
  });

  it("lets one request take longer than the others", async () => {
    const slow = (_url: string, init: RequestInit) => new Promise<Response>((done, fail) => {
      setTimeout(() => done(Response.json("finished")), 40);
      init.signal!.addEventListener("abort", () => fail(init.signal!.reason));
    });
    const client = createHttpClient({ baseUrl: "http://a.test", fetch: slow, timeoutMillis: 5, retries: 0 });
    await expect(client.get("/")).rejects.toMatchObject({ kind: "timeout" });
    expect(await client.get("/", { timeoutMillis: 1000 })).toBe("finished");
  });

  describe("realtime", () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it("delivers events by type and reconnects until told to stop", async () => {
      const sockets: any[] = [];
      const client = createRealtimeClient<{ type: "ping"; n: number } | { type: "lain" }>({
        url: "/ws", retryDelayMillis: 100,
        createSocket: (url) => { const s: any = { url, close: () => s.onclose?.(), send: vi.fn() }; sockets.push(s); return s; },
      });
      const seen: number[] = [];
      const stop = client.on("ping", (e) => seen.push(e.n));
      client.connect(); client.connect();
      expect(sockets).toHaveLength(1);
      expect(sockets[0].url).toMatch(/^ws:.*\/ws$/);
      sockets[0].onopen();
      sockets[0].onmessage({ data: '{"type":"ping","n":1}' });
      sockets[0].onmessage({ data: '{"type":"lain"}' });
      sockets[0].onclose();
      expect([seen, client.isConnected.value]).toEqual([[1], false]);
      await vi.advanceTimersByTimeAsync(100);
      expect(sockets).toHaveLength(2);
      sockets[1].onopen();
      stop();
      sockets[1].onmessage({ data: '{"type":"ping","n":2}' });
      expect(seen).toEqual([1]);
      client.disconnect();
      await vi.advanceTimersByTimeAsync(60_000);
      expect(sockets).toHaveLength(2);
    });
  });
});
