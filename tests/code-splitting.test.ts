// @vitest-environment node
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildFixture, fixture, type BuiltSite } from "./build-support.ts";

let site: BuiltSite;
let files: Map<string, string>;
beforeAll(async () => {
  site = await buildFixture(fixture("split"), {}, { base: "/sub/" });
  const names = await readdir(join(site.dir, "dist/assets"));
  files = new Map(await Promise.all(names.map(async (n) => [n, await site.read(`assets/${n}`)] as const)));
}, 60_000);
afterAll(() => site.dispose());

const fileWith = (text: string) => [...files].filter(([, code]) => code.includes(text)).map(([name]) => name);
const preloaded = (html: string) => [...html.matchAll(/<link rel="modulepreload" crossorigin href="\/sub\/assets\/([^"]+)">/g)].map((m) => m[1]);

describe("code splitting per page", () => {
  it("puts every page in its own file, apart from the start file", async () => {
    const html = await site.read("index.html");
    const start = /<script type="module" crossorigin src="\/sub\/assets\/([^"]+)">/.exec(html)![1];
    for (const text of ["about-page-text", "missing-page-text", "chart-of-", "the-legend-of-"]) {
      expect(fileWith(text), text).toHaveLength(1);
      expect(fileWith(text), text).not.toContain(start);
    }
  });

  it("names the files a page needs in its HTML, with the parts it shows", async () => {
    const home = await site.read("index.html");
    expect(preloaded(home)).toEqual(expect.arrayContaining([...fileWith("chart-of-"), ...fileWith("the-legend-of-")]));
    expect(preloaded(home)).not.toContain(fileWith("about-page-text")[0]);
    const about = await site.read("about/index.html");
    expect(preloaded(about)).toEqual(fileWith("about-page-text"));
    expect(about).toContain(`<link rel="stylesheet" crossorigin href="/sub/assets/${fileWith(".about-only")[0]}">`);
  });

  it("exports lazy parts as finished HTML and lists them for the browser", async () => {
    const home = await site.read("id/index.html");
    expect(home).toContain("chart-of-sales</figure>");
    expect(home).toContain("the-legend-of-inner</figcaption>");
    expect(home).not.toContain("Loading sales");
    const data = JSON.parse(/<script id="compose-typescript-data"[^>]*>(.*?)<\/script>/.exec(home)![1]);
    expect(data).toMatchObject({ url: "/id", status: 200, data: { greeting: "Hello id" }, layout: { year: 2026 } });
    expect(data.lazy).toHaveLength(2);
  });

  it("tells the browser which pages have data, and keeps load() on the server", () => {
    const code = [...files.values()].join("\n");
    expect(code).toMatch(/hasLoad:!0,rendering:[`"]server[`"]/);
    expect(code).not.toMatch(/only-on-the-server|password of the database/);
    expect(code).not.toMatch(/sitemaps\.org|Method not allowed/);
  });

  it("writes a redirect as a page that refreshes", async () => {
    expect(await site.read("old/index.html")).toContain('content="0;url=/sub/about"');
    expect(JSON.parse(await site.read("id/old/data.json"))).toMatchObject({ redirect: "/sub/id/about" });
  });

  it("exports the frame of a page that renders in the browser", async () => {
    const tool = await site.read("tool/index.html");
    expect(tool).toContain('<div id="app"></div>');
    expect(tool).toContain("<title>Tool</title>");
    expect(tool).toContain('"layout":{"year":2026}');
  });

  it("leaves pages made per request out of the export, but in the sitemap", async () => {
    await expect(site.read("account/index.html")).rejects.toThrow();
    const sitemap = await site.read("sitemap.xml");
    expect(sitemap).toContain("https://split.test/sub/id/account");
    expect(sitemap).not.toContain("news");
  });
});
