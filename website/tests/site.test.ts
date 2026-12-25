import { execFile } from "node:child_process";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { ROOT } from "../plugins/docs.ts";
import { ALL_PAGES } from "../src/navigation.ts";

/** Builds the real site once and looks at the files that visitors would get. */
const pages = new Map<string, string>();
let outDir = "";
let files: string[] = [];

beforeAll(async () => {
  outDir = await mkdtemp(join(ROOT, "node_modules/.site-test-"));
  // In a process of its own, because the page would start itself in the simulated browser of this test.
  await promisify(execFile)(join(ROOT, "node_modules/.bin/vite"), ["build", "--outDir", outDir], {
    cwd: ROOT, env: { ...process.env, NODE_ENV: "production", VITEST: undefined, VITE_SITE_URL: "" } as unknown as NodeJS.ProcessEnv,
  });
  files = (await readdir(outDir, { recursive: true })).map((file) => file.replaceAll("\\", "/"));
  for (const file of files.filter((name) => name.endsWith("index.html"))) {
    pages.set(`/${file.replace(/\/?index\.html$/, "")}`, await readFile(join(outDir, file), "utf8"));
  }
}, 120_000);
afterAll(async () => {
  await rm(outDir, { recursive: true, force: true });
  await rm(`${outDir}-server`, { recursive: true, force: true });
});

const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");

describe("the exported site", () => {
  test("has every page of the navigation, and an index of all pages", () => {
    for (const path of ["/", "/contents", ...ALL_PAGES.map((page) => page.path)]) expect([...pages.keys()]).toContain(path);
    expect(files).toContain("404.html");
  });

  test("has no broken link or anchor", () => {
    const ids = new Map([...pages].map(([path, html]) => [path, new Set([...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]))]));
    const broken: string[] = [];
    for (const [path, html] of pages) {
      // Links in the live examples count too.
      for (const [, href] of html.matchAll(/<a [^>]*?href="([^"]+)"/g)) {
        if (/^(https?:|mailto:)/.test(href)) continue;
        const [target, anchor] = href.replace(/&amp;/g, "&").split("#");
        const to = target || path;
        if (!pages.has(to) || (anchor && !ids.get(to)!.has(anchor))) broken.push(`${path}: ${href}`);
      }
    }
    expect(broken).toEqual([]);
  });

  test("every id is there once", () => {
    for (const [path, html] of pages) {
      const ids = [...html.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), path).toEqual([]);
    }
  });

  test("every page can be found and shared: title, description, address", () => {
    const titles = new Set<string>();
    for (const [path, html] of pages) {
      const { head } = parse(html);
      const title = head.querySelector("title")!.textContent!;
      expect(titles.has(title), title).toBe(false);
      titles.add(title);
      expect(head.querySelector("meta[name=description]")?.getAttribute("content")?.length, path).toBeGreaterThan(40);
      expect(head.querySelector("link[rel=canonical]")?.getAttribute("href"), path).toBe(`https://compose-typescript.example${path}`);
    }
  });

  test("the sitemap lists the pages", async () => {
    const sitemap = await readFile(join(outDir, "sitemap.xml"), "utf8");
    for (const path of pages.keys()) expect(sitemap).toContain(`<loc>https://compose-typescript.example${path}</loc>`);
  });

  test("can be read without JavaScript: one heading for the page, its text, and code", () => {
    for (const [path, html] of pages) {
      const { body } = parse(html);
      expect(body.querySelectorAll("h1").length, path).toBe(1);
      expect(body.querySelectorAll("main").length, path).toBe(1);
      expect(html, path).not.toContain("There is no example");
    }
    expect(pages.get("/docs/state")).toContain("holds a value in");
    expect(pages.get("/components/buttons")!.match(/data-example=/g)).toHaveLength(4);
  });

  test("headings do not skip a level", () => {
    for (const [path, html] of pages) {
      const levels = [...parse(html).querySelectorAll("article h1, article h2, article h3")].filter((el) => !el.closest("[data-example]")).map((el) => Number(el.tagName[1]));
      for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `${path}, heading ${i + 1}`).toBeLessThanOrEqual(1);
    }
  });

  test("texts and option tables are not in the scripts, except for the search", async () => {
    for (const file of files.filter((name) => name.endsWith(".js") && !name.includes("search"))) {
      const code = await readFile(join(outDir, file), "utf8");
      expect(code, file).not.toContain("Use one filled button per screen");
      expect(code, file).not.toContain("Shows a spinner in place of the content");
    }
  });
});
