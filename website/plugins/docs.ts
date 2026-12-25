import { globSync, readFileSync } from "node:fs";
import type { Plugin } from "vite";
import { compileArticle } from "../src/content/compile.ts";
import { ALL_PAGES } from "../src/navigation.ts";
import { entriesOf, type SearchEntry } from "../src/search/entries.ts";
import { FRAMEWORK, readApi, type ApiEntry } from "./api-reference.ts";

export const ROOT = `${FRAMEWORK}website/`;

/** Text and headings of all pages, in the order of the navigation. */
export const buildSearchIndex = (api: ApiEntry[]): SearchEntry[] =>
  ALL_PAGES.flatMap(({ path }) => {
    let text: string;
    try {
      text = readFileSync(`${ROOT}content${path}.md`, "utf8");
    } catch {
      return []; // the list of all components is made of the others
    }
    const example = (id: string) => readFileSync(`${ROOT}src/examples/${id}.ts`, "utf8");
    return entriesOf(path, compileArticle(text, { api, example }), api);
  });

/**
 * Two modules that are made while building:
 * - "virtual:api" holds what the types of the framework say, for the option tables.
 * - "virtual:search" is the index of the search. It is a file of its own that is downloaded when the search is opened.
 */
const docs = (): Plugin => {
  /** Reading the types takes a second or two, and the browser and server builds need the same answer. */
  let api: ApiEntry[] | null = null;
  const modules: Record<string, () => unknown> = {
    "virtual:api": () => (api ??= readApi()),
    "virtual:search": () => buildSearchIndex((api ??= readApi())),
  };

  return {
    name: "website:docs",
    resolveId: (id) => (id in modules ? { id: `\0${id}`, moduleSideEffects: false } : null),
    load(id) {
      const make = id.startsWith("\0") && modules[id.slice(1)];
      if (!make) return null;
      // JSON.parse is faster than a large object literal, for the browser and for the bundler.
      return { code: `export default JSON.parse(${JSON.stringify(JSON.stringify(make()))});`, moduleSideEffects: false };
    },
    configureServer(server) {
      const files = [`${ROOT}content`, `${FRAMEWORK}src`];
      server.watcher.add(files);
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

export const listFiles = (pattern: string): string[] => globSync(pattern, { cwd: ROOT }).map((file) => file.replaceAll("\\", "/")).sort();
