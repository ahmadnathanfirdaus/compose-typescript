// @vitest-environment node
import { createLogger, createServer, preview, type ViteDevServer } from "vite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import composeTs from "../plugin/index.js";
import { buildFixture, fixture } from "./build-support.ts";

const signedIn = { headers: { cookie: "name=Ani", accept: "text/html" } };

// The first request compiles the framework, which takes a while on a busy computer.
describe("the dev server", { timeout: 60_000 }, () => {
  let server: ViteDevServer;
  let origin: string;
  const errors: string[] = [];
  const ask = (path: string, init?: RequestInit) => fetch(origin + path, init);
  beforeAll(async () => {
    vi.stubEnv("VITEST", undefined); // with it, the plugin leaves hot reload out
    const customLogger = { ...createLogger("silent"), error: (message: string) => void errors.push(message) };
    server = await createServer({
      root: fixture("split"), configFile: false, customLogger, plugins: [composeTs({ pwa: { name: "Split", icons: ["/logo.svg"], dev: true } })],
      server: { port: 0, host: "127.0.0.1", ws: false }, optimizeDeps: { noDiscovery: true },
    });
    await server.listen();
    origin = `http://127.0.0.1:${(server.httpServer!.address() as { port: number }).port}`;
  }, 30_000);
  afterAll(async () => {
    await server?.close();
    vi.unstubAllEnvs();
  });

  it("makes pages per request, like the build", async () => {
    const page = await ask("/account?tab=x", signedIn);
    const html = await page.text();
    expect(html).toContain("Ani on x</h1>");
    expect(html).toContain("/@vite/client");
    expect(page.headers.getSetCookie()).toHaveLength(1);
    expect((await ask("/id/account", { headers: { accept: "text/html" }, redirect: "manual" })).headers.get("location")).toBe("/id/sign-in?next=/account");
    expect((await ask("/news/gone", { headers: { accept: "text/html" } })).status).toBe(404);
    expect(await (await ask("/slow", { headers: { accept: "text/html" } })).text()).toContain('<template id="compose-typescript-page">');
  });

  it("leaves the other pages to the browser, with their data", async () => {
    expect(await (await ask("/about", { headers: { accept: "text/html" } })).text()).toContain('<div id="app"></div>');
    expect(await (await ask("/__compose-typescript/data?path=/id")).json()).toEqual({ status: 200, data: { greeting: "Hello id" }, layout: { year: 2026 } });
    expect(await (await ask(`/__compose-typescript/data?path=${encodeURIComponent("/account?tab=y")}`, signedIn)).json()).toMatchObject({ data: { tab: "y" } });
  });

  it("tells the terminal what failed", async () => {
    expect((await ask("/__compose-typescript/data?path=/news/broken")).status).toBe(500);
    expect(errors.join("\n")).toMatch(/load\(\) failed: Error: password of the database\n\s+at .*\[slug\]\.ts/);
  });

  it("downloads pages when they are opened, and each of them accepts its own edits", async () => {
    const main = await (await ask("/src/main.ts")).text();
    expect(main).toMatch(/"\.\/pages\/about\.ts": \(\) => import\("\/src\/pages\/about\.ts"\)/);
    for (const page of ["about", "account", "slow"]) {
      const code = await (await ask(`/src/pages/${page}.ts`)).text();
      expect(code, page).toContain("import.meta.hot.accept");
      expect(code).not.toMatch(/^export (const|async function) load(?! = true)/m);
    }
  });

  it("serves the manifest, and a worker that stores nothing", async () => {
    expect(await (await ask("/manifest.webmanifest")).json()).toMatchObject({ name: "Split", theme_color: "#f5f6f7" });
    const worker = await ask("/sw.js");
    expect(worker.headers.get("content-type")).toContain("javascript");
    expect(await worker.text()).toContain("notificationclick");
  });
});

describe("vite preview", () => {
  it("answers like the real host", async () => {
    const site = await buildFixture(fixture("split"));
    const server = await preview({
      root: fixture("split"), configFile: false, logLevel: "silent", plugins: [composeTs()], build: { outDir: `${site.dir}/dist` }, preview: { port: 0, host: "127.0.0.1" },
    });
    try {
      const origin = `http://127.0.0.1:${(server.httpServer.address() as { port: number }).port}`;
      expect(await (await fetch(`${origin}/about/`)).text()).toContain("about-page-text");
      // Links have no slash at the end. Vite alone would send the home page here.
      expect(await (await fetch(`${origin}/about?from=x`)).text()).toContain("about-page-text");
      expect(await (await fetch(`${origin}/account?tab=x`, signedIn)).text()).toContain("Ani on x</h1>");
      const missing = await fetch(`${origin}/nowhere`);
      expect([missing.status, (await missing.text()).includes("missing-page-text")]).toEqual([404, true]);
    } finally {
      await server.close();
      await site.dispose();
    }
  }, 60_000);
});
