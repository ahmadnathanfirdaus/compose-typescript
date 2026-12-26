import { describe, expect, test } from "vitest";
import api, { looks } from "virtual:api";
import { listFiles } from "../plugins/docs.ts";
import { summaryOf } from "../shared/content/reference.ts";
import { SUMMARIES } from "../shared/content/summaries.ts";
import { entriesFor, siteOf } from "../shared/content/entries-for.ts";
import * as materialWords from "../material/src/look-words.ts";
import * as uiWords from "../ui/src/look-words.ts";
import { fieldsOf, LIBRARIES, SITE_IDS, textPaths } from "./all-sites.ts";

const pagesOf = (site: (typeof SITE_IDS)[number]) => LIBRARIES[site].componentPages();
const twice = (names: string[]) => names.filter((name, i) => names.indexOf(name) !== i);
const small = (name: string) => name[0].toLowerCase() + name.slice(1);

/**
 * Components of Compose Material whose page is still to be written. Take a name out when its page is there; the test fails when a name
 * is here for nothing. Those with a small letter are no components, but something else that a theme can change, such as what all charts
 * have in common. This list has to become empty.
 */
const WITHOUT_PAGE = new Set<string>([]);

describe.each(SITE_IDS)("components of %s", (site) => {
  const own = api.filter((entry) => entry.isComponent && siteOf(entry) === site);
  const listed = pagesOf(site).flatMap((page) => page.names);

  test("every exported component has a page, and only one", () => {
    const names = own.map((entry) => entry.name);
    const missing = names.filter((name) => !listed.includes(name));
    const known = site === "material" ? names.filter((name) => WITHOUT_PAGE.has(name)) : [];
    expect(missing.filter((name) => !known.includes(name)), "without a page").toEqual([]);
    expect(known.filter((name) => !missing.includes(name)), "has a page, so take it out of WITHOUT_PAGE").toEqual([]);
    expect(listed.filter((name) => !names.includes(name)), "not on the right site, or gone").toEqual([]);
    expect(twice(listed), "on two pages").toEqual([]);
  });

  test("every component can be told in one line", () => {
    for (const entry of own) if (listed.includes(entry.name)) expect(summaryOf(entry), entry.name).toMatch(/^\S.{6,}[.!?)]$/);
  });

  test("every page about components shows a live example", () => {
    for (const { path } of pagesOf(site)) expect(LIBRARIES[site].articleOf(path)!.blocks.some((block) => block.kind === "example"), path).toBe(true);
  });

  test.skipIf(site === "framework")("every page of a design system says what to do and what not to do", () => {
    for (const path of textPaths(site).filter((each) => each.startsWith("/components/"))) {
      const advice = LIBRARIES[site].articleOf(path)!.blocks.filter((block) => block.kind === "advice");
      expect(advice.length, path).toBe(1);
      expect(advice[0].dos.length + advice[0].donts.length, path).toBeGreaterThan(1);
    }
  });
});

test("nothing is in WITHOUT_PAGE or has a summary that no longer exists", () => {
  const names = entriesFor("material", api).filter((entry) => siteOf(entry) === "material").map((entry) => entry.name);
  expect([...WITHOUT_PAGE].filter((name) => !names.includes(name) && !looks.material.some((look) => look.name === name))).toEqual([]);
  expect(Object.keys(SUMMARIES).filter((name) => !api.some((entry) => entry.isComponent && entry.name === name))).toEqual([]);
});

describe.each([["ui", uiWords], ["material", materialWords]] as const)("colors and parts of %s", (site, { exceptionsOf, lookWord }) => {
  const names = looks[site].map((look) => look.name);
  /** On no page, because the page of the component is still to be written. */
  const waiting = site === "material" ? names.filter((name) => [...WITHOUT_PAGE].some((component) => small(component) === name)) : [];

  test("everything that a theme can change is on exactly one page", () => {
    const shown = textPaths(site).flatMap((path) => LIBRARIES[site].articleOf(path)!.blocks.flatMap((block) => (block.kind === "looks" ? block.looks.map((look) => look.name) : [])));
    expect([...shown, ...waiting].toSorted()).toEqual(names.toSorted());
  });
  test("every name has words, and there are no words for a name that is gone", () => {
    for (const look of looks[site].filter(({ name }) => !waiting.includes(name))) {
      for (const kind of ["colors", "parts"] as const) for (const name of look[kind]) expect(lookWord(look.name, kind, name), `${look.name}.${kind}.${name}`).not.toBe("");
    }
    const gone = exceptionsOf().filter(({ look, kind, name }) => !looks[site].find((each) => each.name === look)?.[kind].includes(name));
    expect(gone).toEqual([]);
  });
});

describe("old addresses", () => {
  /** The addresses of 0.1, which search engines and other sites know. They have to answer for as long as this site exists. */
  const OF_0_1: Record<string, string[]> = {
    buttons: ["Button", "IconButton", "Link"], text: ["Text", "RichText"], surfaces: ["Card", "Badge"], "text-fields": ["TextField"], choices: ["Checkbox", "Switch"],
    search: ["Autocomplete"], dates: ["DatePickerField"], scaffold: ["Scaffold"], navigation: ["Tabs"], dialogs: ["AlertDialog"], menus: ["DropdownMenu"], feedback: ["Skeleton"],
    tables: ["DataTable"], files: ["FileDropZone"], "image-tools": ["ImageCropper"], audio: ["AudioPlayer"], layout: [], media: [], lists: [], gestures: [], composition: [], video: [], devices: [],
  };
  test("each still has a page that knows the components it had", () => {
    const files = listFiles("content/components/*.md");
    for (const [slug, names] of Object.entries(OF_0_1)) {
      expect(files, slug).toContain(`content/components/${slug}.md`);
      const moved = LIBRARIES.framework.articleOf(`/components/${slug}`)!.blocks.flatMap((block) => (block.kind === "moved" ? block.components : []));
      for (const name of names) expect(moved.find((each) => each.name === name)?.href, `${slug}#${name}`).toMatch(new RegExp(`#${name}$`));
    }
  });
  test("a page that moved has no components of its own", () => {
    for (const file of listFiles("content/components/*.md")) {
      const fields = fieldsOf("framework", file.slice("content".length, -".md".length));
      if (fields.isMoved) expect([fields.components, typeof fields.moved], file).toEqual([undefined, "string"]);
    }
  });
});
