import { execFile } from "node:child_process";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { pathsOf, ROOT, SITES } from "../plugins/sites.ts";
import { listFiles } from "../plugins/docs.ts";
import { FOLDERS } from "../shared/folders.ts";
import type { SiteId } from "../shared/site.ts";

/** Builds all sites once, in a folder of a domain as they are published, and looks at the files that visitors would get. */
const BASE = "/compose-typescript/";
const HOST = "https://compose-typescript.example";
/** By their address without the folder: "/docs/state", "/ui/components/button". */
const pages = new Map<string, string>();
let outDir = "";
let files: string[] = [];

beforeAll(async () => {
  outDir = await mkdtemp(join(ROOT, "node_modules/.site-test-"));
  // In processes of their own, because the pages would start themselves in the simulated browser of this test.
  await promisify(execFile)(process.execPath, [join(ROOT, "scripts/build.mjs"), "--base", BASE, "--outDir", outDir], {
    cwd: ROOT, env: { ...process.env, NODE_ENV: "production", VITEST: undefined, VITE_SITE_URL: "" } as unknown as NodeJS.ProcessEnv,
  });
  files = (await readdir(outDir, { recursive: true })).map((file) => file.replaceAll("\\", "/"));
  for (const file of files.filter((name) => name.endsWith("index.html"))) {
    pages.set(`/${file.replace(/\/?index\.html$/, "")}`, await readFile(join(outDir, file), "utf8"));
  }
  for (const [path, html] of pages) facts.set(path, read(html));
}, 180_000);
afterAll(() => rm(outDir, { recursive: true, force: true }));

/** Without scripts and drawings, so the simulated browser has enough memory for every page. */
const parse = (html: string) => new DOMParser().parseFromString(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ""), "text/html");
interface Page { title: string; description: string; canonical: string; h1: number; main: number; levels: number[]; footer: string }
/** What the tests below ask, read once. */
const read = (html: string): Page => {
  const { head, body } = parse(html);
  const own = (selector: string) => [...body.querySelectorAll(selector)].filter((el) => !el.closest("[data-example]"));
  return {
    title: head.querySelector("title")!.textContent!, description: head.querySelector("meta[name=description]")?.getAttribute("content") ?? "",
    canonical: head.querySelector("link[rel=canonical]")?.getAttribute("href") ?? "",
    h1: own("h1").length, main: own("main").length, levels: own("article h1, article h2, article h3").map((el) => Number(el.tagName[1])), footer: body.querySelector("footer")!.textContent!,
  };
};
const facts = new Map<string, Page>();
const siteOf = (path: string) => (/^\/(ui|material)(?:\/|$)/.exec(path)?.[1] ?? "framework") as SiteId;
const DESIGN_SYSTEMS = ["ui", "material"] as const;
const addressOf = (path: string) => `${HOST}${BASE}${path.slice(1)}${/^\/(ui|material)$/.test(path) ? "/" : ""}`;

describe("the exported sites", () => {
  test("have every page of their navigation, an index of all pages, and the old addresses", () => {
    const expected = [
      ...["/", "/contents", ...pathsOf(SITES.framework)], ...DESIGN_SYSTEMS.flatMap((site) => ["", "/contents", ...pathsOf(SITES[site])].map((path) => `/${site}${path}`)),
      ...listFiles("content/components/*.md").map((file) => file.slice("content".length, -".md".length)),
    ];
    for (const path of expected) expect([...pages.keys()]).toContain(path);
    expect(files).toEqual(expect.arrayContaining(["404.html", "ui/404.html", "material/404.html"]));
  });

  test("have no broken link or anchor, also from one to the other", () => {
    const ids = new Map([...pages].map(([path, html]) => [path, new Set([...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]))]));
    const broken: string[] = [];
    const between = new Map<string, number>();
    for (const [path, html] of pages) {
      // Links in the live examples count too.
      for (const [, href] of html.matchAll(/<a [^>]*?href="([^"]+)"/g)) {
        if (/^(https?:|mailto:)/.test(href)) continue;
        const [target, anchor] = href.replace(/&amp;/g, "&").split("#");
        const isInside = !target || `${target}/`.startsWith(BASE);
        const to = target ? `/${target.slice(BASE.length)}`.replace(/(.)\/$/, "$1").split("?")[0] : path;
        if (!isInside || !pages.has(to) || (anchor && !ids.get(to)!.has(anchor))) broken.push(`${path}: ${href}`);
        const way = `${siteOf(path)} to ${siteOf(to)}`;
        between.set(way, (between.get(way) ?? 0) + 1);
      }
    }
    expect(broken).toEqual([]);
    // In the header or the footer of every page at least.
    for (const from of ["framework", ...DESIGN_SYSTEMS] as const) {
      const count = [...pages.keys()].filter((path) => siteOf(path) === from).length;
      for (const to of ["framework", ...DESIGN_SYSTEMS]) expect(between.get(`${from} to ${to}`), `${from} to ${to}`).toBeGreaterThanOrEqual(count);
    }
  });

  test("every id is there once", () => {
    for (const [path, html] of pages) {
      const ids = [...html.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), path).toEqual([]);
    }
  });

  test("every page can be found and shared: title, description, address", () => {
    const titles = new Set<string>();
    for (const [path, { title, description, canonical }] of facts) {
      expect(titles.has(title), title).toBe(false);
      titles.add(title);
      expect(description.length, path).toBeGreaterThan(40);
      expect(canonical, path).toBe(addressOf(path));
    }
  });

  test.each([
    ["ui", "Compose UI for compose-typescript", /not affiliated with Google or with Jetpack Compose/g], ["material", "Compose Material for compose-typescript", /Compose Material belongs to neither MUI nor Google/g],
  ] as const)("%s says whose it is: in every title, and once in the footer", async (site, name, sentence) => {
    const all = [...facts].filter(([path]) => siteOf(path) === site).map(([, page]) => page);
    expect(all.length).toBeGreaterThan(5);
    for (const { title, footer } of [...all, read(await readFile(join(outDir, site, "404.html"), "utf8"))]) {
      expect(title).toContain(name);
      expect(footer.match(sentence), title).toHaveLength(1);
    }
  });

  test("each site only downloads the design system that it is drawn with", async () => {
    const wrong = { framework: /--material-/, ui: /--material-/, material: /--ui-/ };
    for (const file of files.filter((name) => /\.(js|css)$/.test(name) && !name.includes("search"))) {
      expect(await readFile(join(outDir, file), "utf8"), file).not.toMatch(wrong[siteOf(`/${file}`)]);
    }
  });

  test("only the site of Compose Material downloads Roboto", () => {
    const fonts = files.filter((name) => /\.woff2?$/.test(name));
    expect(fonts).toEqual([expect.stringMatching(/^material\/assets\/roboto-latin-/)]);
  });

  test("the sitemaps list the pages, and robots.txt names all of them", async () => {
    const [framework, ui, material, robots] = await Promise.all([...Object.values(FOLDERS).map((folder) => `${folder}sitemap.xml`), "robots.txt"].map((file) => readFile(join(outDir, file), "utf8")));
    const sitemaps = { framework, ui, material };
    for (const path of pages.keys()) expect(sitemaps[siteOf(path)]).toContain(`<loc>${addressOf(path)}</loc>`);
    expect(robots.match(/^Sitemap: .*$/gm)).toEqual(Object.values(FOLDERS).map((folder) => `Sitemap: ${HOST}${BASE}${folder}sitemap.xml`));
    for (const site of DESIGN_SYSTEMS) expect(files).not.toContain(`${site}/robots.txt`);
  });

  test("can be read without JavaScript: one heading for the page, its text, and code", () => {
    for (const [path, html] of pages) {
      expect([facts.get(path)!.h1, facts.get(path)!.main], path).toEqual([1, 1]);
      expect(html, path).not.toContain("There is no example");
    }
    expect(pages.get("/docs/state")).toContain("holds a value in");
    expect(pages.get("/ui/components/button")!.match(/data-example=/g)).toHaveLength(3);
    // A page that moved is a list of links, for those without scripts.
    expect(pages.get("/components/buttons")).toContain(`href="${BASE}ui/components/button#Button"`);
  });

  test("headings do not skip a level", () => {
    for (const [path, { levels }] of facts) {
      for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `${path}, heading ${i + 1}`).toBeLessThanOrEqual(1);
    }
  });

  test("texts and option tables are not in the scripts, except for the search", async () => {
    for (const file of files.filter((name) => name.endsWith(".js") && !name.includes("search"))) {
      const code = await readFile(join(outDir, file), "utf8");
      for (const text of ["Put two filled buttons next to each other", "holds a value in", "Width and height in px, or a name"]) expect(code, `${file}: ${text}`).not.toContain(text);
    }
  });
});
