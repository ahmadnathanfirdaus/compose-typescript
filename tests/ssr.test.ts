// @vitest-environment node
import { spawn, spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { get } from "node:http";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { buildFixture, fixture, type BuiltSite } from "./build-support.ts";

type Handler = (request: Request) => Promise<Response>;
let site: BuiltSite;
let handler: Handler;
beforeAll(async () => {
  site = await buildFixture(fixture("split"));
  ({ handler } = await import(/* @vite-ignore */ pathToFileURL(join(site.dir, "dist-server/handler.mjs")).href));
}, 60_000);
afterAll(() => site?.dispose());

const ask = (path: string, init?: RequestInit) => handler(new Request(`https://split.test${path}`, init));
const signedIn = { headers: { cookie: "a=1; name=Budi%20S; b=2" } };
const embedded = (html: string) => JSON.parse(/<script id="compose-typescript-data"[^>]*>(.*?)<\/script>/.exec(html)![1]);
/** Expected failures are logged on the server; the text goes here instead of the test output. */
const quietly = async <T>(work: () => Promise<T>): Promise<{ result: T; logged: string }> => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const result = await work();
    return { result, logged: log.mock.calls.flat().map((x) => (x instanceof Error ? x.message : String(x))).join("\n") };
  } finally {
    log.mockRestore();
  }
};

describe("pages per request", () => {
  it("gives load() the cookies and the address, and sends back status, headers, and cookies", async () => {
    const response = await ask("/account?tab=photos", signedIn);
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(html).toContain("Budi S on photos</h1>");
    expect(html).toContain("<title>Account of Budi S</title>");
    expect(html).toContain("Footer 2026");
    expect(html).toMatch(/<link rel="modulepreload" crossorigin href="\/assets\/account-/);
    expect(response.headers.get("x-secret-length")).toBe("18");
    expect(response.headers.getSetCookie()).toEqual(["seen=yes%3B%20or%20no; Path=/; Max-Age=60; HttpOnly; Secure; SameSite=Lax"]);
    expect(embedded(html)).toMatchObject({ url: "/account", data: { name: "Budi S", tab: "photos" } });
  });

  it("answers the data of a page for moving around in the browser", async () => {
    const response = await ask("/id/account/data.json?tab=about", signedIn);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(await response.json()).toEqual({ status: 200, data: { name: "Budi S", tab: "about" }, layout: { year: 2026 } });
  });

  it("redirects in the language of the page, also for data", async () => {
    const page = await ask("/id/account");
    expect([page.status, page.headers.get("location")]).toEqual([302, "/id/sign-in?next=/account"]);
    expect(await (await ask("/account/data.json")).json()).toMatchObject({ redirect: "/sign-in?next=/account" });
  });

  it("keeps personal pages out of shared caches, and only caches what asks for it", async () => {
    const caching = async (path: string, init?: RequestInit) => (await ask(path, init)).headers.get("cache-control");
    expect(await caching("/account", signedIn)).toBe("private, no-cache");
    expect(await caching("/account")).toBe("private, no-cache");
    expect(await caching("/news/a")).toBe("public, s-maxage=60");
    expect(await caching("/news/a/data.json")).toBe("public, s-maxage=60");
    expect(await caching("/news/gone")).toBe("private, no-cache");
  });

  it("answers missing pages with the 404 page and its status", async () => {
    for (const path of ["/nowhere", "/news/gone", "/%E0%A4%A"]) {
      const response = await ask(path);
      const html = await response.text();
      expect(response.status, path).toBe(404);
      expect(html).toContain("missing-page-text");
      expect(html).toContain('<meta name="robots" content="noindex"');
    }
    expect((await ask("/news/gone/data.json")).status).toBe(404);
    expect((await ask("/news/closed")).status).toBe(410);
  });

  it("answers failures with status 500 and the error screen, without telling what went wrong", async () => {
    for (const [path, cause] of [["/news/broken", "password of the database"], ["/news/crash", "crashed while composing"]]) {
      const { result, logged } = await quietly(async () => {
        const response = await ask(path);
        return { status: response.status, html: await response.text() };
      });
      expect(result.status).toBe(500);
      expect(result.html).toContain("This page could not be loaded.");
      expect(result.html).toContain("Footer 2026");
      expect(result.html).not.toContain(cause);
      expect(embedded(result.html).status).toBe(500);
      expect(logged).toContain(cause);
    }
    const { result } = await quietly(() => ask("/news/broken/data.json"));
    expect([result.status, await result.json()]).toEqual([500, { status: 500, layout: { year: 2026 } }]);
  });

  it("goes on normally after a page that crashed", async () => {
    await quietly(() => ask("/news/crash"));
    expect(await (await ask("/news/after")).text()).toContain("News after</h1>");
  });

  it("does not mix requests that run at the same time", async () => {
    const paths = Array.from({ length: 30 }, (_, i) => `/news/x${i}-${(i * 7) % 20}`);
    const pages = await Promise.all(paths.map(async (path) => (await ask(path)).text()));
    const alone = await (await ask(paths[3])).text();
    pages.forEach((html, i) => expect(html).toContain(`News x${i}-${(i * 7) % 20}</h1>`));
    expect(pages[3]).toBe(alone);
  });

  it("also makes pages that are normally exported or rendered in the browser", async () => {
    expect(await (await ask("/")).text()).toContain("the-legend-of-inner</figcaption>");
    const tool = await (await ask("/tool")).text();
    expect(tool).toContain('<div id="app"></div>');
  });

  it("only reads", async () => {
    const post = await ask("/news/a", { method: "POST", body: "x" });
    expect([post.status, post.headers.get("allow")]).toEqual([405, "GET, HEAD"]);
    const head = await ask("/news/a", { method: "HEAD" });
    expect([head.status, await head.text()]).toEqual([200, ""]);
  });
});

describe("streaming", () => {
  const chunks = async (response: Response) => {
    const all: string[] = [];
    const decoder = new TextDecoder();
    for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) all.push(decoder.decode(chunk));
    return all;
  };

  it("sends the layout first and the page when load() is done", async () => {
    const parts = await chunks(await ask("/slow"));
    expect(parts).toHaveLength(2);
    expect(parts[0]).toContain("one-moment");
    expect(parts[0]).toContain("Footer 2026");
    expect(parts[0]).not.toContain("compose-typescript-data");
    expect(parts[1]).toContain('<template id="compose-typescript-page">');
    expect(parts[1]).toContain("finally &lt;/script&gt;&lt;b&gt;here</h1>");
    expect(parts[1]).toContain("letter-spacing:7px");
    expect(embedded(parts[1])).toMatchObject({ url: "/slow", data: { text: "finally </script><b>here" } });
    expect(parts[1].trimEnd()).toMatch(/<\/body><\/html>$/);
  });

  it("handles what is only known after the start", async () => {
    expect((await chunks(await ask("/slow?how=missing")))[1]).toContain("missing-page-text");
    expect((await chunks(await ask("/id/slow?how=away")))[1]).toContain('location.replace("/id/about")');
    const { result, logged } = await quietly(async () => chunks(await ask("/slow?how=broken")));
    expect(result[1]).toContain("This page could not be loaded.");
    expect(result.join("")).not.toContain("password");
    expect(logged).toContain("password");
  });

  it("stops when the visitor leaves", async () => {
    const { logged } = await quietly(async () => {
      const reader = (await ask("/slow")).body!.getReader();
      await reader.read();
      await reader.cancel();
      await new Promise((resolve) => setTimeout(resolve, 120));
    });
    expect(logged).toBe("");
  });
});

describe("the build output on real servers", () => {
  it("uses nothing that only Node has", async () => {
    const code = await Promise.all(["app.mjs", "handler.mjs", "files.mjs"].map((f) => readFile(join(site.dir, "dist-server", f), "utf8")));
    expect(code.join("\n")).not.toMatch(/from\s*["']node:|require\(|\bprocess\.|\b__dirname\b/);
  });

  const serve = async (runtime: string, work: (origin: string) => Promise<void>) => {
    const child = spawn(runtime, [join(site.dir, "dist-server/server.mjs")], { env: { ...process.env, PORT: "0", HOST: "127.0.0.1" } });
    try {
      const port = await new Promise<string>((resolve, reject) => {
        child.stdout.on("data", (text) => resolve(/port (\d+)/.exec(String(text))![1]));
        child.stderr.on("data", (text) => reject(new Error(String(text))));
        child.on("error", reject);
      });
      await work(`http://127.0.0.1:${port}`);
    } finally {
      child.kill();
    }
  };
  /** fetch() tidies addresses up, and this one has to arrive as it is. */
  const rawStatus = (origin: string, path: string) => new Promise<number>((resolve, reject) => {
    const { hostname, port } = new URL(origin);
    get({ hostname, port, path }, (res) => { res.resume(); resolve(res.statusCode!); }).on("error", reject);
  });

  for (const runtime of ["node", "bun"]) {
    it.skipIf(spawnSync(runtime, ["--version"]).status !== 0)(`serves files and pages with ${runtime}`, async () => {
      await writeFile(join(site.dir, "dist/words.txt"), "0123456789");
      await serve(runtime, async (origin) => {
        const page = await fetch(`${origin}/account?tab=x`, signedIn);
        expect(await page.text()).toContain("Budi S on x</h1>");
        expect(page.headers.getSetCookie()).toHaveLength(1);
        expect((await fetch(`${origin}/account`, { redirect: "manual" })).headers.get("location")).toBe("/sign-in?next=/account");

        const home = await (await fetch(origin)).text();
        const script = await fetch(origin + /src="(\/assets\/[^"]+)"/.exec(home)![1]);
        expect(script.headers.get("cache-control")).toContain("immutable");
        expect(script.headers.get("content-type")).toContain("javascript");
        expect(script.headers.get("x-content-type-options")).toBe("nosniff");
        const again = await fetch(`${origin}/logo.svg`, { headers: { "if-none-match": (await fetch(`${origin}/logo.svg`)).headers.get("etag")! } });
        expect(again.status).toBe(304);
        const part = await fetch(`${origin}/words.txt`, { headers: { range: "bytes=2-4" } });
        expect([part.status, await part.text(), part.headers.get("content-range")]).toEqual([206, "234", "bytes 2-4/10"]);

        const slow = (await fetch(`${origin}/slow`)).body!.getReader();
        expect(new TextDecoder().decode((await slow.read()).value)).not.toContain("finally");
        await slow.cancel();

        for (const path of ["/../dist-server/files.mjs", "/%2e%2e/dist-server/files.mjs", "/..%2fdist-server%2ffiles.mjs", "/nowhere"]) {
          expect(await rawStatus(origin, path), path).toBe(404);
        }
      });
    }, 20_000);
  }
});
