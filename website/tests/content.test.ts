import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import api from "virtual:api";
import { listFiles, ROOT } from "../plugins/docs.ts";
import type { Block, Inline } from "../src/content/blocks.ts";
import { outlineOf } from "../src/content/blocks.ts";
import { articleOf, componentPages } from "../src/content/library.ts";
import { examples } from "../src/examples/index.ts";
import { ALL_PAGES } from "../src/navigation.ts";

/** These are not made of one text file. */
const WITHOUT_TEXT = new Set(["/components"]);
const PATHS = ALL_PAGES.map((page) => page.path).filter((path) => !WITHOUT_TEXT.has(path));

const linksIn = (blocks: readonly Block[]): string[] => {
  const inLine = (content: readonly Inline[]) => content.flatMap((part) => (typeof part === "object" && part.kind === "link" ? [part.href] : []));
  return blocks.flatMap((block) => {
    switch (block.kind) {
      case "text":
      case "note": return inLine(block.content);
      case "list": return block.items.flatMap(inLine);
      case "table": return [...block.head, ...block.rows.flat()].flatMap(inLine);
      default: return [];
    }
  });
};

describe("pages", () => {
  test("the navigation and the text files are the same set", () => {
    const files = listFiles("content/*/*.md").map((file) => file.slice("content".length, -".md".length));
    expect([...PATHS].sort()).toEqual(files.sort());
  });

  test.each(PATHS)("%s can be compiled and says what it is about", (path) => {
    const article = articleOf(path)!;
    expect(article.title.length).toBeGreaterThan(2);
    // Search engines cut off at about 160 characters.
    expect(article.description.length).toBeGreaterThan(40);
    expect(article.description.length).toBeLessThanOrEqual(165);
    expect(outlineOf(article.blocks).length).toBeGreaterThan(1);
  });

  test.each(PATHS)("%s has no broken link", (path) => {
    for (const href of linksIn(articleOf(path)!.blocks)) {
      if (/^https?:/.test(href)) continue;
      const [target, anchor] = href.split("#");
      expect([...PATHS, ...WITHOUT_TEXT, "/", "/contents"], `${path} links to ${href}`).toContain(target);
      if (anchor) expect(outlineOf(articleOf(target)!.blocks).map((item) => item.id), `${path} links to ${href}`).toContain(anchor);
    }
  });

  test("the texts have no em dashes and no leftover marks", () => {
    for (const path of PATHS) {
      const text = readFileSync(`${ROOT}content${path}.md`, "utf8");
      expect(text, path).not.toMatch(/—| – |TODO|FIXME/);
    }
  });
});

describe("components", () => {
  test("every exported component has a page, and only one", () => {
    const listed = componentPages().flatMap((page) => page.names);
    const exported = api.filter((entry) => entry.isComponent).map((entry) => entry.name);
    expect(exported.filter((name) => !listed.includes(name)), "without a page").toEqual([]);
    expect(listed.filter((name) => !exported.includes(name)), "not in the framework").toEqual([]);
    expect(listed.filter((name, i) => listed.indexOf(name) !== i), "on two pages").toEqual([]);
  });

  test("every page about components shows a live example", () => {
    for (const { path } of componentPages()) {
      expect(articleOf(path)!.blocks.some((block) => block.kind === "example"), path).toBe(true);
    }
  });
});

describe("examples", () => {
  const files = listFiles("src/examples/*/*.ts").map((file) => file.slice("src/examples/".length, -".ts".length));
  const shown = [...PATHS.flatMap((path) => articleOf(path)!.blocks.flatMap((block) => (block.kind === "example" ? [block.id] : []))), "home/counter"];

  test("what runs is the file whose source is shown", () => {
    // index.ts maps each name to an import of the file with the same name.
    const index = readFileSync(`${ROOT}src/examples/index.ts`, "utf8");
    for (const id of Object.keys(examples)) expect(index).toContain(`"${id}": lazyComposable(() => import("./${id}.ts")`);
  });

  test("every example is on a page, and every page finds its examples", () => {
    expect(shown.filter((id) => !(id in examples))).toEqual([]);
    expect(Object.keys(examples).filter((id) => !shown.includes(id))).toEqual([]);
    // Files that hold no example are imported by one.
    expect(files.filter((id) => !(id in examples))).toEqual(["dates/labels"]);
  });

  test("their lines fit on the page", () => {
    for (const id of files) {
      const source = readFileSync(`${ROOT}src/examples/${id}.ts`, "utf8");
      const long = source.split("\n").filter((line) => line.length > 88 && !/^\s*"[^"]*";?$/.test(line));
      expect(long, id).toEqual([]);
    }
  });

  test("the files that they load exist", () => {
    for (const id of files) {
      const source = readFileSync(`${ROOT}src/examples/${id}.ts`, "utf8");
      for (const [, path] of source.matchAll(/publicUrl\("([^"]+)"\)/g)) expect(existsSync(`${ROOT}public${path}`), path).toBe(true);
    }
  });
});
