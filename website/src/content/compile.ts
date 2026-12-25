import type { ApiEntry } from "../../plugins/api-reference.ts";
import type { Article, Block } from "./blocks.ts";
import { highlight } from "./highlight.ts";
import { parsePage } from "./markdown.ts";
import { describeComponent } from "./reference.ts";

export interface Sources {
  /** Source of a live example by its name, e.g. "buttons/variants". */
  example: (id: string) => string | undefined;
  api: readonly ApiEntry[];
}

/** The names in the `components` line at the top of a page. */
export const componentsOf = (fields: Record<string, string>): string[] => (fields.components ?? "").split(",").map((name) => name.trim()).filter(Boolean);

/** Turns the text of a page into what the page shows, with the examples and option tables in place. */
export const compileArticle = (source: string, { example, api }: Sources): Article => {
  const { fields, blocks } = parsePage(source);
  if (!fields.title || !fields.description) throw new Error("A page needs a title and a description at the top");

  const component = (name: string): Block => {
    const entry = api.find((e) => e.name === name);
    if (!entry) throw new Error(`The framework has no "${name}"`);
    return { kind: "component", id: name, component: describeComponent(entry) };
  };
  return {
    title: fields.title,
    description: fields.description,
    blocks: blocks.flatMap((block): Block[] => {
      if (block.kind !== "directive") return [block];
      if (block.name === "components") return componentsOf(fields).map(component);
      if (block.name !== "example") throw new Error(`Unknown directive "::${block.name}"`);
      const code = example(block.value);
      if (code === undefined) throw new Error(`There is no example "${block.value}"`);
      return [{ kind: "example", id: block.value, tokens: highlight(code.trimEnd(), "ts") }];
    }),
  };
};
