import api from "virtual:api";
import type { Article } from "./blocks.ts";
import { compileArticle, type Sources } from "./compile.ts";
import { parsePage } from "./markdown.ts";

/**
 * All texts and the source of all examples. Only load() uses this file, so none of it is in the download of a visitor:
 * a page gets its own compiled text and nothing else.
 */
const texts = import.meta.glob<string>("../../content/**/*.md", { query: "?raw", import: "default", eager: true });
/** The same files that `examples/index.ts` runs. */
const examples = import.meta.glob<string>("../examples/*/*.ts", { query: "?raw", import: "default", eager: true });

export const sources: Sources = { api, example: (id) => examples[`../examples/${id}.ts`] };

const textOf = (path: string): string | undefined => texts[`../../content${path}.md`];

/** The page of a path such as "/docs/state", or undefined when there is none. */
export const articleOf = (path: string): Article | undefined => {
  const text = textOf(path);
  if (text === undefined) return undefined;
  try {
    return compileArticle(text, sources);
  } catch (cause) {
    throw new Error(`content${path}.md: ${cause instanceof Error ? cause.message : cause}`, { cause });
  }
};

/** Names of the pages in one folder, for staticPaths(). */
export const slugsIn = (folder: "docs" | "components"): string[] =>
  Object.keys(texts).flatMap((file) => /content\/(\w+)\/([\w-]+)\.md$/.exec(file)?.slice(1) ?? []).flatMap((part, i, all) =>
    (i % 2 && all[i - 1] === folder ? [part] : []));

/** For every page with components: its path and the names on it. */
export const componentPages = (): { path: string; names: string[] }[] =>
  slugsIn("components").map((slug) => {
    const { fields } = parsePage(textOf(`/components/${slug}`)!);
    return { path: `/components/${slug}`, names: (fields.components ?? "").split(",").map((name) => name.trim()).filter(Boolean) };
  });
