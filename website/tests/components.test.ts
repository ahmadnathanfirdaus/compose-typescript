import { describe, expect, test } from "vitest";
import api, { looks } from "virtual:api";
import { listFiles } from "../plugins/docs.ts";
import { summaryOf } from "../shared/content/reference.ts";
import { SUMMARIES } from "../shared/content/summaries.ts";
import { exceptionsOf, lookWord } from "../ui/src/look-words.ts";
import { fieldsOf, LIBRARIES, SITE_IDS, textPaths } from "./both-sites.ts";

const pagesOf = (site: (typeof SITE_IDS)[number]) => LIBRARIES[site].componentPages();
const isUi = (from: string) => /^compose-typescript\/ui(\/|$)/.test(from);
const twice = (names: string[]) => names.filter((name, i) => names.indexOf(name) !== i);

describe("components", () => {
  const listed = SITE_IDS.flatMap((site) => pagesOf(site).flatMap((page) => page.names));
  const exported = api.filter((entry) => entry.isComponent);

  test("every exported component has a page, and only one", () => {
    const names = exported.map((entry) => entry.name);
    expect(names.filter((name) => !listed.includes(name)), "without a page").toEqual([]);
    expect(listed.filter((name) => !names.includes(name)), "not in the framework").toEqual([]);
    expect(twice(listed), "on two pages").toEqual([]);
  });

  test("every component can be told in one line", () => {
    for (const entry of exported) expect(summaryOf(entry), entry.name).toMatch(/^\S.{6,}[.!?)]$/);
    expect(Object.keys(SUMMARIES).filter((name) => !exported.some((entry) => entry.name === name)), "gone").toEqual([]);
  });

  test("those of Compose UI are on its site, and all others are on the site of the framework", () => {
    for (const site of SITE_IDS) {
      const wrong = pagesOf(site).flatMap((page) => page.names).filter((name) => isUi(exported.find((entry) => entry.name === name)!.from) !== (site === "ui"));
      expect(wrong, site).toEqual([]);
    }
  });

  test("every page about components shows a live example", () => {
    for (const site of SITE_IDS) {
      for (const { path } of pagesOf(site)) expect(LIBRARIES[site].articleOf(path)!.blocks.some((block) => block.kind === "example"), path).toBe(true);
    }
  });

  test("every page of Compose UI says what to do and what not to do", () => {
    for (const path of textPaths("ui").filter((each) => each.startsWith("/components/"))) {
      const advice = LIBRARIES.ui.articleOf(path)!.blocks.filter((block) => block.kind === "advice");
      expect(advice.length, path).toBe(1);
      expect(advice[0].dos.length + advice[0].donts.length, path).toBeGreaterThan(1);
    }
  });
});

describe("colors and parts", () => {
  test("everything that a theme can change is on exactly one page", () => {
    const shown = textPaths("ui").flatMap((path) => LIBRARIES.ui.articleOf(path)!.blocks.flatMap((block) => (block.kind === "looks" ? block.looks.map((look) => look.name) : [])));
    expect(shown.toSorted()).toEqual(looks.map((look) => look.name).toSorted());
  });
  test("every name has words, and there are no words for a name that is gone", () => {
    for (const look of looks) {
      for (const kind of ["colors", "parts"] as const) for (const name of look[kind]) expect(lookWord(look.name, kind, name), `${look.name}.${kind}.${name}`).not.toBe("");
    }
    const gone = exceptionsOf().filter(({ look, kind, name }) => !looks.find((each) => each.name === look)?.[kind].includes(name));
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
