import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { listFiles } from "../plugins/docs.ts";
import { ROOT, SITES } from "../plugins/sites.ts";
import { outlineOf } from "../shared/content/blocks.ts";
import type { SiteId } from "../shared/site.ts";
import { examples as materialExamples } from "../material/src/examples/index.ts";
import { examples as frameworkExamples } from "../src/examples/index.ts";
import { examples as uiExamples } from "../ui/src/examples/index.ts";
import { ALL_TEXTS, fieldsOf, LIBRARIES, linksIn, ofCode, SITE_IDS, textOf, textPaths } from "./all-sites.ts";

const anchorsOf = (site: SiteId, path: string): string[] =>
  ofCode(site)[path] ?? LIBRARIES[site].articleOf(path)!.blocks.flatMap((block) => (block.kind === "moved" ? block.components.map(({ name }) => name) : outlineOf([block]).map(({ id }) => id)));

describe("pages", () => {
  test.each(SITE_IDS)("%s: the navigation and the text files are the same set", (site) => {
    const folder = SITES[site].root.slice(ROOT.length);
    const files = listFiles(`${folder}content/*/*.md`).map((file) => file.slice(`${folder}content`.length, -".md".length));
    // Pages that only point to a new place are for old links, and not in the navigation.
    expect(textPaths(site).toSorted()).toEqual(files.filter((path) => !fieldsOf(site, path).isMoved).toSorted());
  });

  test.each(ALL_TEXTS)("%s %s can be compiled and says what it is about", (site, path) => {
    const article = LIBRARIES[site].articleOf(path)!;
    expect(article.title.length).toBeGreaterThan(2);
    // Search engines cut off at about 160 characters.
    expect(article.description.length).toBeGreaterThan(40);
    expect(article.description.length).toBeLessThanOrEqual(165);
    expect(outlineOf(article.blocks).length).toBeGreaterThan(1);
  });

  test.each(ALL_TEXTS)("%s %s has no broken link, also to another site", (site, path) => {
    for (const href of linksIn(LIBRARIES[site].articleOf(path)!.blocks)) {
      if (/^https?:/.test(href)) continue;
      const [, other, target, anchor] = /^(?:(framework|ui|material):)?([^#]*)(?:#(.+))?$/.exec(href)!;
      const to = (other ?? site) as SiteId;
      expect([...textPaths(to), ...Object.keys(ofCode(to))], `links to ${href}`).toContain(target);
      if (anchor) expect(anchorsOf(to, target), `links to ${href}`).toContain(anchor);
    }
  });

  test("the texts have no em dashes and no leftover marks", () => {
    for (const [site, path] of ALL_TEXTS) expect(textOf(site, path), path).not.toMatch(/—| – |TODO|FIXME/);
  });
});

describe.each([["framework", frameworkExamples, ["home/counter"]], ["ui", uiExamples, []], ["material", materialExamples, []]] as const)("examples of %s", (site, examples, elsewhere) => {
  const folder = `${SITES[site].root}src/examples/`;
  const files = listFiles(`${folder.slice(ROOT.length)}*/*.ts`).map((file) => (ROOT + file).slice(folder.length, -".ts".length));
  const paths = textPaths(site);
  const shown: string[] = [...paths.flatMap((path) => LIBRARIES[site].articleOf(path)!.blocks.flatMap((block) => (block.kind === "example" ? [block.id] : []))), ...elsewhere];

  test("what runs is the file whose source is shown", () => {
    // index.ts maps each name to an import of the file with the same name.
    const index = readFileSync(`${folder}index.ts`, "utf8");
    for (const id of Object.keys(examples)) expect(index).toContain(`"${id}": lazyComposable(() => import("./${id}.ts")`);
  });

  test("every example is on a page, and every page finds its examples", () => {
    expect(shown.filter((id) => !(id in examples))).toEqual([]);
    expect(Object.keys(examples).filter((id) => !shown.includes(id))).toEqual([]);
    // Files that hold no example are imported by one.
    expect(files.filter((id) => !(id in examples) && !id.endsWith("/labels"))).toEqual([]);
  });

  test("their lines fit on the page", () => {
    for (const id of files) {
      const source = readFileSync(`${folder}${id}.ts`, "utf8");
      expect(source.split("\n").filter((line) => line.length > 88 && !/^\s*(const [A-Z]+ = )?"[^"]*";?$/.test(line)), id).toEqual([]);
    }
  });

  test("the files that they load exist", () => {
    for (const id of files) {
      const source = readFileSync(`${folder}${id}.ts`, "utf8");
      for (const [, path] of source.matchAll(/publicUrl\("([^"]+)"\)/g)) expect(existsSync(`${ROOT}public${path}`), path).toBe(true);
    }
  });
});
