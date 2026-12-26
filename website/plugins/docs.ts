import { existsSync, globSync, readFileSync } from "node:fs";
import type { Plugin } from "vite";
import { compileArticle, componentsOf } from "../shared/content/compile.ts";
import { entriesFor } from "../shared/content/entries-for.ts";
import { parsePage } from "../shared/content/markdown.ts";
import { summaryOf } from "../shared/content/reference.ts";
import { entriesOf, type SearchEntry } from "../shared/search/entries.ts";
import type { SiteId } from "../shared/site.ts";
import { lookWord as materialWord } from "../material/src/look-words.ts";
import { OWN_PAGES as MATERIAL_PAGES } from "../material/src/own-pages.ts";
import { lookWord as uiWord } from "../ui/src/look-words.ts";
import { OWN_PAGES as UI_PAGES } from "../ui/src/own-pages.ts";
import { FRAMEWORK, readApi, type Api } from "./api-reference.ts";
import { pathsOf, ROOT, SITES, type SiteFiles } from "./sites.ts";

/** The text files of a site by their path, in the order of the navigation, and then those that are not in it. */
const textsOf = (site: SiteFiles): { path: string; text: string }[] => {
  const all = globSync("content/*/*.md", { cwd: site.root }).map((file) => file.replaceAll("\\", "/").slice("content".length, -".md".length)).sort();
  const paths = [...new Set([...pathsOf(site), ...all])].filter((path) => existsSync(`${site.root}content${path}.md`));
  return paths.map((path) => ({ path, text: readFileSync(`${site.root}content${path}.md`, "utf8") }));
};

/** Pages that are made of code. */
const codeEntries = (site: SiteId): SearchEntry[] => Object.entries({ framework: {}, ui: UI_PAGES, material: MATERIAL_PAGES }[site] as Record<string, { title: string; description: string }>).map(([href, { title, description }]) => ({ href, page: title, heading: "", text: description }));

/** Text and headings of all pages of a site, in the order of the navigation. */
const ownEntries = (site: SiteFiles, { entries, looks }: Api): SearchEntry[] => {
  const api = entriesFor(site.id, entries);
  const own = site.id === "framework" ? { looks: [] } : { looks: looks[site.id], lookWord: site.id === "ui" ? uiWord : materialWord };
  return textsOf(site).filter(({ text }) => !parsePage(text).fields.isMoved).flatMap(({ path, text }) => {
    const example = (id: string) => readFileSync(`${site.root}src/examples/${id}.ts`, "utf8");
    return entriesOf(path, compileArticle(text, { api, example, ...own, movedTo: () => path }), api);
  });
};

/** One line per page and per component of another site, so nobody has to know which one has the answer. */
const otherEntries = (site: SiteFiles, { entries }: Api): SearchEntry[] => {
  const api = entriesFor(site.id, entries);
  return textsOf(site).flatMap(({ path, text }): SearchEntry[] => {
    const { fields } = parsePage(text);
    if (fields.isMoved) return [];
    const [href, common] = [`${site.id}:${path}`, { page: fields.title, site: site.id }];
    return [
      { ...common, href, heading: "", text: fields.description },
      ...componentsOf(fields).map((name) => ({ ...common, href: `${href}#${name}`, heading: name, text: summaryOf(api.find((entry) => entry.name === name)!) })),
    ];
  });
};

/** The framework finds everything. Whoever works with a design system would only be confused by the Button of the other one. */
const OTHERS: Record<SiteId, SiteId[]> = { framework: ["ui", "material"], ui: ["framework"], material: ["framework"] };

export const buildSearchIndex = (id: SiteId, api: Api): SearchEntry[] =>
  [...ownEntries(SITES[id], api), ...codeEntries(id), ...OTHERS[id].flatMap((other) => otherEntries(SITES[other], api))];

/**
 * Two modules that are made while building:
 * - "virtual:api" holds what the types of the framework say, for the option tables.
 * - "virtual:search" is the index of the search. It is a file of its own that is downloaded when the search is opened.
 */
const docs = (site: SiteId): Plugin => {
  /** Reading the types takes a second or two, and the browser and server builds need the same answer. */
  let api: Api | null = null;
  const parse = (value: unknown) => `JSON.parse(${JSON.stringify(JSON.stringify(value))})`;
  // JSON.parse is faster than a large object literal, for the browser and for the bundler.
  const modules: Record<string, () => string> = {
    "virtual:api": () => {
      const { entries, looks } = (api ??= readApi());
      return `export default ${parse(entries)};\nexport const looks = ${parse(looks)};`;
    },
    "virtual:search": () => `export default ${parse(buildSearchIndex(site, (api ??= readApi())))};`,
  };

  return {
    name: "website:docs",
    resolveId: (id) => (id in modules ? { id: `\0${id}`, moduleSideEffects: false } : null),
    load(id) {
      const make = id.startsWith("\0") && modules[id.slice(1)];
      return make ? { code: make(), moduleSideEffects: false } : null;
    },
    configureServer(server) {
      const texts = Object.values(SITES).map(({ root }) => `${root}content`);
      server.watcher.add([...texts, `${FRAMEWORK}src`]);
      server.watcher.on("change", (file) => {
        const isText = file.endsWith(".md");
        if (!isText && !file.startsWith(`${FRAMEWORK}src`)) return;
        if (!isText) api = null;
        for (const environment of Object.values(server.environments)) {
          for (const name of Object.keys(modules)) {
            const module = environment.moduleGraph.getModuleById(`\0${name}`);
            if (module) environment.moduleGraph.invalidateModule(module);
          }
        }
        if (isText) server.ws.send({ type: "full-reload" });
      });
    },
  };
};
export default docs;

export const listFiles = (pattern: string): string[] =>
  globSync(pattern, { cwd: ROOT, exclude: (file) => /node_modules|dist/.test(String(file)) }).map((file) => file.replaceAll("\\", "/")).sort();
