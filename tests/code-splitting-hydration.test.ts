// @vitest-environment node
import { cp, readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Window } from "happy-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { populateGlobal } from "vitest/runtime";
import { buildFixture, fixture, type BuiltSite } from "./build-support.ts";
import { collectListeners, fakeHistory, settle } from "./fake-history.ts";

/** Runs the files that the build wrote in a DOM, the way a browser does after it received the HTML. */
let site: BuiltSite;
let handler: (request: Request) => Promise<Response>;
let visits = 0;
let forgetListeners: () => void;
let browser: ReturnType<typeof fakeHistory>;
let requests: string[];
const rules: string[] = [];

beforeAll(async () => {
  site = await buildFixture(fixture("split"));
  ({ handler } = await import(/* @vite-ignore */ pathToFileURL(join(site.dir, "dist-server/handler.mjs")).href));
  // Only now: the build and the server parts have to find a world without a document.
  populateGlobal(globalThis, new Window({ url: "http://localhost/" }), { bindFunctions: true });
  CSSStyleSheet.prototype.insertRule = (rule) => rules.push(rule);
}, 60_000);
afterAll(() => site?.dispose());
beforeEach(() => {
  forgetListeners = collectListeners();
  requests = [];
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("fetch", async (path: string) => {
    requests.push(path);
    const name = path.split("?")[0];
    const body = await readFile(join(site.dir, "dist", name), "utf8").catch(() => null);
    return body === null ? serve(path) : new Response(body, { headers: { "content-type": "application/json" } });
  });
});
afterEach(() => {
  forgetListeners();
  browser.restore();
  vi.unstubAllGlobals();
});

const serve = async (path: string) => {
  const { headers, status, body } = await handler(new Request(`http://localhost${path}`, { headers: { cookie: "name=Budi" } }));
  return new Response(body, { headers, status });
};
/** Shows the HTML and starts the app in it. Every visit gets its own copy of the files, so nothing is there from before. */
const visit = async (path: string, html: string) => {
  browser = fakeHistory(path);
  history.scrollRestoration = "auto";
  const page = new DOMParser().parseFromString(html, "text/html");
  document.head.innerHTML = page.head.innerHTML;
  document.body.innerHTML = page.body.innerHTML;
  const copy = join(site.dir, `visit-${++visits}`);
  await cp(join(site.dir, "dist/assets"), copy, { recursive: true });
  const start = /<script type="module" crossorigin src="\/assets\/([^"]+)"/.exec(html)![1];
  const root = document.getElementById("app")!;
  const removed: string[] = [];
  const watcher = new MutationObserver((changes) => {
    for (const { removedNodes } of changes) removed.push(...[...removedNodes].map((n) => n.textContent ?? ""));
  });
  watcher.observe(root, { childList: true, subtree: true });
  // Vite waits for the style sheet of a page, which this DOM does not fetch.
  new MutationObserver((changes) => {
    for (const { addedNodes } of changes) for (const node of addedNodes) if ((node as Element).localName === "link") node.dispatchEvent(new Event("load"));
  }).observe(document.head, { childList: true });
  return {
    root, removed,
    start: async () => {
      await import(/* @vite-ignore */ pathToFileURL(join(copy, start)).href);
      // The last thing it does when the page is ready.
      await vi.waitFor(() => expect(history.scrollRestoration).toBe("manual"), 10_000);
      await settle();
    },
  };
};
const click = (selector: string, label: string) =>
  [...document.querySelectorAll<HTMLElement>(selector)].find((e) => e.textContent!.startsWith(label))!.click();

describe("exported HTML and its split code", { timeout: 30_000 }, () => {
  it("is taken over without replacing anything, lazy parts included", async () => {
    const page = await visit("/", await site.read("index.html"));
    const [title, chart, legend] = ["h1", "figure", "figcaption"].map((tag) => document.querySelector(tag)!);
    const before = page.root.innerHTML;
    await page.start();
    expect(page.root.innerHTML.replace(/ tabindex="-1"/, "")).toBe(before);
    expect(page.removed).toEqual([]);
    expect([title, chart, legend]).toEqual(["h1", "figure", "figcaption"].map((tag) => document.querySelector(tag)));
    click("button", "Click");
    await settle();
    expect(document.querySelector("button")!.textContent).toBe("Click 1");
    expect(requests).toEqual([]);
  });

  it("goes on to pages whose code is fetched then, and to pages made per request", async () => {
    const page = await visit("/", await site.read("index.html"));
    await page.start();
    click("a", "About");
    await vi.waitFor(() => expect(document.querySelector("h1")!.textContent).toBe("about-page-text"), 10_000);
    expect(document.title).toBe("About");
    // The rules of a page that comes later go to the layer they belong to, whatever came before.
    expect(rules.filter((rule) => rule.includes("letter-spacing")).map((rule) => rule.split("{")[0])).toEqual(["@layer k.base", "@layer k.md"]);
    expect(document.getElementById("compose-typescript-css")!.textContent).toMatch(/^@layer k\.reset,k\.base,k\.sm,k\.md,/);
    history.pushState(null, "", "/account?tab=late");
    dispatchEvent(new PopStateEvent("popstate"));
    await vi.waitFor(() => expect(document.querySelector("h1")!.textContent).toBe("Budi on late"), 10_000);
    expect(requests).toEqual(["/account/data.json?tab=late"]);
  });

  it("takes over pages made per request, failures included", async () => {
    const page = await visit("/account?tab=a", await (await serve("/account?tab=a")).text());
    const title = document.querySelector("h1");
    await page.start();
    expect(document.querySelector("h1")).toBe(title);
    expect(page.removed).toEqual([]);

    forgetListeners();
    forgetListeners = collectListeners();
    browser.restore();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = await visit("/news/broken", await (await serve("/news/broken")).text());
    error.mockRestore();
    await broken.start();
    expect(document.querySelector("h1")!.textContent).toBe("This page could not be loaded.");
    expect(broken.removed).toEqual([]);
  });

  it("starts a page that renders in the browser from an empty frame", async () => {
    const page = await visit("/tool", await site.read("tool/index.html"));
    expect(page.root.childElementCount).toBe(0);
    await page.start();
    expect(document.querySelector("h1")!.textContent).toBe(`width ${window.innerWidth}`);
    expect(document.querySelector("footer")!.textContent).toBe("Footer 2026");
  });

  it("shows a streamed page once its script has run", async () => {
    const html = await (await serve("/slow")).text();
    await visit("/slow", html);
    expect(document.querySelector("#app h1")).toBeNull();
    const script = [...document.body.querySelectorAll("script")].find((s) => s.textContent!.includes("compose-typescript-next-css"))!;
    new Function(script.textContent!)();
    expect(document.querySelector("#app h1")!.textContent).toBe("finally </script><b>here");
    expect(document.getElementById("compose-typescript-css")!.textContent).toContain("letter-spacing:7px");
    expect(document.getElementById("compose-typescript-page")).toBeNull();
  });
});
