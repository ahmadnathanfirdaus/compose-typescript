import api, { looks } from "virtual:api";
import type { SiteId } from "../site.ts";
import type { Article } from "./blocks.ts";
import { compileArticle, componentsOf, type Sources } from "./compile.ts";
import { entriesFor } from "./entries-for.ts";
import { parsePage } from "./markdown.ts";

/** Files by their path, from import.meta.glob() with `?raw`. */
export type Texts = Record<string, string>;

export interface ComponentPage {
  /** Its path on the site, such as "/components/button". */
  path: string;
  names: string[];
}

export interface Library {
  sources: Sources;
  /** The page of a path such as "/docs/state", or undefined when there is none. */
  articleOf(path: string): Article | undefined;
  /** Names of the pages in one folder, for staticPaths(). */
  slugsIn(folder: string): string[];
  /** For every page with components: its path and the names on it. */
  componentPages(): ComponentPage[];
}

/** "../../content/docs/state.md" becomes "/docs/state". */
const pathOf = (file: string): string => /content(\/[\w-]+\/[\w-]+)\.md$/.exec(file)![1];

export const componentPagesIn = (texts: Texts): ComponentPage[] =>
  Object.entries(texts).map(([file, text]) => ({ path: pathOf(file), names: componentsOf(parsePage(text).fields) })).filter((page) => page.names.length);

/**
 * All texts and the source of all examples of one site. Only load() uses this, so none of it is in the download of a visitor:
 * a page gets its own compiled text and nothing else.
 */
export const createLibrary = ({ site, texts, examples, ...more }: { site: SiteId; texts: Texts; examples: Texts } & Pick<Sources, "lookWord" | "movedTo">): Library => {
  const byPath = new Map(Object.entries(texts).map(([file, text]) => [pathOf(file), text]));
  const byId = new Map(Object.entries(examples).map(([file, text]) => [/examples\/(.+)\.ts$/.exec(file)![1], text]));
  const sources: Sources = { api: entriesFor(site, api), looks: site === "framework" ? [] : looks[site], example: (id) => byId.get(id), ...more };
  return {
    sources,
    articleOf: (path) => {
      const text = byPath.get(path);
      if (text === undefined) return undefined;
      try {
        return compileArticle(text, sources);
      } catch (cause) {
        throw new Error(`content${path}.md: ${cause instanceof Error ? cause.message : cause}`, { cause });
      }
    },
    slugsIn: (folder) => [...byPath.keys()].flatMap((path) => (path.startsWith(`/${folder}/`) ? [path.slice(folder.length + 2)] : [])),
    componentPages: () => componentPagesIn(texts),
  };
};
