// @vitest-environment node
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PwaOptions } from "../plugin/index.js";
import { buildFixture, fixture, type BuiltSite } from "./build-support.ts";
import { createWorkerScope, type WorkerSurroundings } from "./worker-scope.ts";

const icons: PwaOptions["icons"] = ["/icon-192.png", { src: "/icon-512.png", purpose: "maskable" }];
const PAGE = { mode: "navigate" };
/** The files of a build, as a host would serve them. */
const hostOf = (site: BuiltSite) => async (request: Request): Promise<Response> => {
  const { pathname } = new URL(request.url);
  const name = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
  const body = await readFile(join(site.dir, "dist", name)).catch(() => null);
  return body ? new Response(body, { headers: { "x-from": "network" } }) : new Response("missing", { status: 404 });
};

describe("an app that renders in the browser", () => {
  let site: BuiltSite;
  let worker: WorkerSurroundings;
  let requests: string[];
  const pwa: PwaOptions = {
    name: "Installable", icons, worker: "/src/worker.ts", badge: "/icon-192.png",
    rules: {
      "/api/live/**": "never", "/api/feed": { strategy: "network-first", maxEntries: 2, timeoutSeconds: 0.05 }, "/api/me": { strategy: "network-first", personal: true },
      "/api/old": { strategy: "cache-first", maxAgeSeconds: 0.05 }, "/media/**": { strategy: "cache-first", maxEntries: 2 }, "https://cdn.test/**": "stale-while-revalidate",
    },
    queue: { paths: ["/api/messages/**"] },
  };
  beforeAll(async () => {
    site = await buildFixture(fixture("installable"), { pwa });
  }, 60_000);
  afterAll(() => site?.dispose());

  const answerWith = (answer: (path: string, request: Request) => Response | Promise<Response>) => worker.online((request) => {
    const url = new URL(request.url);
    requests.push(`${request.method} ${url.pathname}`);
    return answer(url.pathname, request);
  });
  beforeEach(async () => {
    worker = createWorkerScope();
    requests = [];
    worker.online(hostOf(site));
    worker.run(await site.read("sw.js"));
    await worker.dispatch("install");
    await worker.dispatch("activate");
  });
  const cacheNames = async () => (await worker.caches.keys()).map((name) => name.replace(/:start:.*/, ":start"));

  it("writes the manifest, its tags, and the badge of the theme", async () => {
    const manifest = JSON.parse(await site.read("manifest.webmanifest"));
    expect(manifest).toMatchObject({
      name: "Installable", id: "/", start_url: "/", scope: "/", display: "standalone", theme_color: "#123456",
      icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" }, { sizes: "512x512", purpose: "maskable" }],
    });
    expect(manifest).not.toHaveProperty("background_color"); // the theme uses a variable there
    const html = await site.read("index.html");
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest">');
    expect(html).toContain('<link rel="apple-touch-icon" href="/icon-192.png">');
    expect(html).toContain('content="#123456"');
  });

  it("starts any page without a connection, from the files it needs", async () => {
    worker.offline();
    for (const path of ["/", "/items/5", "/budi"]) {
      const page = await worker.ask(path, PAGE);
      expect(await page!.text(), path).toContain('<div id="app"></div>');
    }
    const html = await site.read("index.html");
    const start = /src="(\/assets\/[^"]+)"/.exec(html)![1];
    expect((await worker.ask(start))!.status).toBe(200);
    const [cache] = [...worker.caches.all].find(([name]) => name.includes(":start:"))!;
    const kept = [...worker.caches.all.get(cache)!.entries.keys()];
    const texts = await Promise.all([...worker.caches.all.get(cache)!.entries.values()].map((r) => r.clone().text()));
    expect(texts.join()).toContain("start-page-text");
    expect(texts.join()).not.toContain("item-page-text");
    expect(kept.length).toBeLessThan(6);
  });

  it("keeps the code of other pages once it was used", async () => {
    const names = JSON.parse(/"assets":(\[[^\]]*\])/.exec(JSON.stringify({ assets: [] }))![1]) as string[];
    expect(names).toEqual([]);
    const html = await site.read("index.html");
    const all = [...html.matchAll(/"(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
    const texts = await Promise.all(all.map(async (path) => [path, await site.read(path)] as const));
    const itemFile = texts.find(([, code]) => code.includes("item-page-text"))![0];
    await worker.ask(itemFile);
    worker.offline();
    expect(await (await worker.ask(itemFile))!.text()).toContain("item-page-text");
  });

  it("leaves files and unknown requests to the browser", async () => {
    expect(await worker.ask("/icon-512.png", PAGE)).toBeNull();
    expect(await worker.ask("/api/other")).toBeNull();
    expect(await worker.ask("/api/live/now")).toBeNull();
    expect(await worker.ask("/api/feed", { method: "POST" })).toBeNull();
    expect(await worker.ask("/media/a.mp4", { headers: { range: "bytes=0-" } })).toBeNull();
    expect(await worker.ask("https://other.test/x")).toBeNull();
  });

  it("network-first: falls back to the stored answer, also when the network is slow", async () => {
    answerWith(() => Response.json("fresh"));
    await worker.ask("/api/feed");
    answerWith(() => new Promise((resolve) => setTimeout(() => resolve(Response.json("late")), 150)));
    expect(await (await worker.ask("/api/feed"))!.json()).toBe("fresh");
    expect(await (await worker.ask("/api/feed"))!.json()).toBe("late");
    worker.offline();
    expect(await (await worker.ask("/api/feed"))!.json()).toBe("late");
    await expect(worker.ask("/api/feed?page=2")).rejects.toThrow("offline");
  });

  it("cache-first: asks once, forgets the oldest, and forgets what is too old", async () => {
    answerWith((path) => new Response(path));
    for (const path of ["/media/1", "/media/1", "/media/2", "/media/3", "/media/1"]) await worker.ask(path);
    expect(requests).toEqual(["GET /media/1", "GET /media/2", "GET /media/3", "GET /media/1"]);
    await worker.ask("/api/old");
    await worker.ask("/api/old");
    await new Promise((resolve) => setTimeout(resolve, 70));
    await worker.ask("/api/old");
    expect(requests.filter((r) => r.endsWith("old"))).toHaveLength(2);
  });

  it("stale-while-revalidate: answers from the cache and looks for something newer", async () => {
    let n = 0;
    answerWith(() => new Response(`v${++n}`));
    const texts = [];
    for (let i = 0; i < 3; i++) texts.push(await (await worker.ask("https://cdn.test/font.css"))!.text());
    expect(texts).toEqual(["v1", "v1", "v2"]);
  });

  it("never stores what is meant for one person, unless the rule says so", async () => {
    const headers: Record<string, string>[] = [{ "cache-control": "private" }, { "cache-control": "no-store" }, { vary: "Cookie" }, { vary: "*" }];
    for (const h of headers) {
      answerWith(() => new Response("mine", { headers: h }));
      await worker.ask("/api/feed");
    }
    answerWith(() => new Response("mine"));
    await worker.ask("/api/feed", { headers: { authorization: "Bearer x" } });
    answerWith(() => new Response("broken", { status: 500 }));
    await worker.ask("/api/feed");
    worker.offline();
    await expect(worker.ask("/api/feed")).rejects.toThrow("offline");

    answerWith(() => new Response("me", { headers: { "cache-control": "private" } }));
    await worker.ask("/api/me");
    worker.offline();
    expect(await (await worker.ask("/api/me"))!.text()).toBe("me");
  });

  it("forgets everything of a person on request", async () => {
    answerWith((path) => new Response(path));
    await worker.ask("/media/1");
    worker.offline();
    await worker.ask("/api/messages/1", { method: "POST", body: "hello" });
    expect(await worker.send({ type: "compose-typescript:clear-data" })).toBe(true);
    expect(worker.records.size).toBe(0);
    expect((await cacheNames()).filter((name) => name.includes("rule"))).toEqual([]);
    expect((await cacheNames()).some((name) => name.endsWith(":start"))).toBe(true);
  });

  describe("requests without a connection", () => {
    it("are kept, answered with 202, and sent in order with the same key", async () => {
      worker.offline();
      const page = worker.addClient("/");
      for (const text of ["one", "two"]) {
        const answer = await worker.ask("/api/messages/7", { method: "POST", body: text, headers: { "content-type": "text/plain" } });
        expect([answer!.status, answer!.headers.get("x-compose-typescript-queued")]).toEqual([202, "1"]);
      }
      expect(page.messages.at(-1)).toEqual({ type: "compose-typescript:queue-changed", count: 2 });
      expect(worker.log).toContain("sync compose-typescript:queue");
      await expect(worker.dispatch("sync", { tag: "compose-typescript:queue" })).rejects.toThrow("offline");

      const sent: string[] = [];
      const keys = new Set<string | null>();
      answerWith(async (_path, request) => {
        sent.push(`${await request.text()} ${request.headers.get("content-type")}`);
        keys.add(request.headers.get("idempotency-key"));
        return new Response(null, { status: 204 });
      });
      expect(await worker.send({ type: "compose-typescript:send-queue" })).toBe(0);
      expect(sent).toEqual(["one text/plain", "two text/plain"]);
      expect(keys.size).toBe(2);
      expect(keys.has(null)).toBe(false);
    });

    it("go before newer ones, and wait again when the server is down", async () => {
      worker.offline();
      await worker.ask("/api/messages/7", { method: "POST", body: "first" });
      answerWith(() => new Response(null, { status: 503 }));
      expect(await worker.send({ type: "compose-typescript:send-queue" })).toBe(1);
      const sent: string[] = [];
      answerWith(async (_path, request) => { sent.push(await request.text()); return new Response("ok"); });
      expect(await (await worker.ask("/api/messages/7", { method: "POST", body: "second" }))!.text()).toBe("ok");
      expect(sent).toEqual(["first", "second"]);
    });

    it("are not kept when they are too large", async () => {
      worker.offline();
      await expect(worker.ask("/api/messages/7", { method: "POST", body: "x".repeat(1_000_001) })).rejects.toThrow("offline");
    });
  });

  describe("a new version", () => {
    it("waits, then replaces the old files and keeps what stayed the same", async () => {
      expect(worker.log).not.toContain("skipWaiting");
      const code = (await site.read("sw.js")).replace(/version:([`"])[\w-]+\1/, 'version:"next"');
      const next = createWorkerScope();
      for (const [name, cache] of worker.caches.all) next.caches.all.set(name, cache);
      (await next.caches.open("compose-typescript:/:assets")).entries.set("https://app.test/assets/left-over-12345678.js", new Response("old"));
      const asked: string[] = [];
      next.online((request) => { asked.push(new URL(request.url).pathname); return hostOf(site)(request); });
      next.run(code);
      await next.dispatch("install");
      expect(asked).toEqual(["/"]); // files with a hash are taken from the version before
      expect((await next.caches.keys()).filter((name) => name.includes(":start:"))).toHaveLength(2);
      await next.send({ type: "compose-typescript:apply-update" });
      expect(next.log).toContain("skipWaiting");
      await next.dispatch("activate");
      expect((await next.caches.keys()).filter((name) => name.includes(":start:"))).toEqual(["compose-typescript:/:start:next"]);
      expect((await next.caches.open("compose-typescript:/:assets")).entries.size).toBe(0);
    });

    it("is not installed when a file is missing", async () => {
      const next = createWorkerScope();
      next.online(() => new Response("gone", { status: 404 }));
      next.run(await site.read("sw.js"));
      await expect(next.dispatch("install")).rejects.toThrow("answered 404");
    });
  });

  describe("push messages", () => {
    const push = (payload: unknown) => worker.dispatch("push", { data: { json: () => (typeof payload === "string" ? JSON.parse(payload) : payload), text: () => String(payload) } });

    it("are shown in the words of the app, with the number on the icon", async () => {
      await push({ subject: "hello", room: 5 });
      await push({ subject: "again", room: 5 });
      await push({ subject: "other", room: 6 });
      expect(worker.shown.map((n) => [n.title, n.options.tag, n.options.data])).toEqual([
        ["AGAIN", "room-5", { url: "/items/5" }], ["OTHER", "room-6", { url: "/items/6" }],
      ]);
      expect(worker.shown[0].options).toMatchObject({ badge: "/icon-192.png", renotify: true });
      expect(worker.log.filter((l) => l.startsWith("badge"))).toEqual(["badge 1", "badge 1", "badge 2"]);
    });

    it("always show something, even when they cannot be read", async () => {
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      await push("not json");
      await push({ nothing: true });
      error.mockRestore();
      expect(worker.shown.map((n) => n.title)).toEqual(["Installable", "Installable"]);
    });

    const click = async (data: object) => {
      const notification = { data, close: vi.fn() };
      await worker.dispatch("notificationclick", { notification });
      expect(notification.close).toHaveBeenCalled();
    };
    it("open the app when it is closed", async () => {
      await click({ url: "/items/5" });
      expect(worker.log).toContain("open https://app.test/items/5");
    });
    it("bring forward the tab that shows the page already", async () => {
      worker.addClient("/", { focused: true });
      worker.addClient("/items/5");
      await click({ url: "/items/5" });
      expect(worker.log.filter((l) => /focus|open|navigate/.test(l))).toEqual(["focus /items/5"]);
    });
    it("let an open app go to the page itself, and load it when the app does not answer", async () => {
      const awake = worker.addClient("/", { visibilityState: "visible", answers: () => true });
      await click({ url: "/items/5" });
      expect(awake.messages).toEqual([{ type: "compose-typescript:open-page", href: "https://app.test/items/5" }]);
      expect(worker.log.filter((l) => /open |navigate/.test(l))).toEqual([]);
      awake.answers = () => undefined;
      await click({ url: "/items/6" });
      expect(worker.log).toContain("navigate https://app.test/items/6");
    });
    it("tell the tab that showed a notification itself", async () => {
      worker.addClient("/a");
      const owner = worker.addClient("/b", { answers: (m) => (m.type === "compose-typescript:notification-click" ? true : undefined) });
      await click({ composeTsId: "n1", url: "/items/9" });
      expect(owner.messages).toEqual([{ type: "compose-typescript:notification-click", id: "n1" }]);
      expect(worker.log).toContain("focus /b");
      expect(worker.log.some((l) => l.startsWith("open") || l.startsWith("navigate"))).toBe(false);
    });

    it("go on after the browser replaced the subscription", async () => {
      const page = worker.addClient("/");
      const bodies: string[] = [];
      answerWith(async (_path, request) => { bodies.push(await request.text()); return new Response(null, { status: 200 }); });
      await worker.dispatch("pushsubscriptionchange", { oldSubscription: { options: { applicationServerKey: "key" }, toJSON: () => ({ endpoint: "old" }) } });
      expect(worker.log).toContain('subscribe {"userVisibleOnly":true,"applicationServerKey":"key"}');
      expect([requests, bodies]).toEqual([["PUT /api/subscription"], ['{"endpoint":"new"}']]);
      expect(page.messages).toEqual([{ type: "compose-typescript:subscription-changed" }]);
    });
  });
});

describe("a site with exported pages", { timeout: 60_000 }, () => {
  let site: BuiltSite;
  let worker: WorkerSurroundings;
  beforeAll(async () => {
    site = await buildFixture(fixture("split"), { pwa: { name: "Split", icons: ["/logo.svg"], offline: "/about" } });
    worker = createWorkerScope();
    worker.online(async (request) => (new URL(request.url).pathname === "/account" ? new Response("my account") : hostOf(site)(request)));
    worker.run(await site.read("sw.js"));
    await worker.dispatch("install");
    await worker.dispatch("activate");
  }, 60_000);
  afterAll(() => site?.dispose());

  it("shows visited pages again, the offline page for others, and never keeps pages made per request", async () => {
    expect(await (await worker.ask("/", PAGE))!.text()).toContain("Hello en");
    await worker.ask("/data.json");
    expect(await (await worker.ask("/account", PAGE))!.text()).toBe("my account");
    worker.offline();
    expect(await (await worker.ask("/", PAGE))!.text()).toContain("Hello en");
    expect(await (await worker.ask("/data.json"))!.json()).toMatchObject({ status: 200 });
    expect(await (await worker.ask("/account", PAGE))!.text()).toContain("about-page-text");
    expect(await (await worker.ask("/id/old", PAGE))!.text()).toMatch(/<html lang="id"[\s\S]*about-page-text/);
    expect(await worker.ask("/account/data.json")).toBeNull();
  });

  it("refuses an offline page that does not exist", async () => {
    await expect(buildFixture(fixture("split"), { pwa: { name: "Split", icons: ["/logo.svg"], offline: "/account" } })).rejects.toThrow("the offline page /account is not an exported page");
  });
});

describe("taking the worker away", () => {
  it("removes what it stored, unregisters, and loads open pages again", async () => {
    const site = await buildFixture(fixture("installable"), { pwa: { name: "x", remove: true } });
    try {
      expect(await site.read("index.html")).not.toContain("manifest");
      const worker = createWorkerScope();
      await worker.caches.open("compose-typescript:/:start:abc");
      await worker.caches.open("someone-else");
      worker.addClient("/items/1");
      worker.run(await site.read("sw.js"));
      await worker.dispatch("install");
      await worker.dispatch("activate");
      expect(await worker.caches.keys()).toEqual(["someone-else"]);
      expect(worker.log).toEqual(["skipWaiting", "unregister", "navigate https://app.test/items/1"]);
      expect(await worker.ask("/", PAGE)).toBeNull();
    } finally {
      await site.dispose();
    }
  }, 60_000);
});

it("works with a config file, which the build reads for each of its bundles", async () => {
  const site = await buildFixture(fixture("installable"), {}, { configFile: `${fixture("installable")}/vite.config.js` });
  expect(JSON.parse(await site.read("manifest.webmanifest")).name).toBe("From a file");
  expect(await site.read("index.html")).toContain('rel="manifest"');
  await site.dispose();
}, 60_000);
