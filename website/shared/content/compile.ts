import type { ApiEntry, ApiLook } from "../../plugins/api-reference.ts";
import type { Article, Block, LookReference, MovedComponent } from "./blocks.ts";
import { highlight } from "./highlight.ts";
import { parseInline, parsePage } from "./markdown.ts";
import { describeComponent, summaryOf } from "./reference.ts";

export interface Sources {
  /** Source of a live example by its name, e.g. "button/variants". */
  example: (id: string) => string | undefined;
  /** What names mean on this site, see entriesFor(). */
  api: readonly ApiEntry[];
  looks: readonly ApiLook[];
  /** What a color or a part of a component is, in words. The types only have the names. */
  lookWord?: (look: string, kind: "colors" | "parts", name: string) => string;
  /** The page of a component on another site. */
  movedTo?: (name: string) => string | undefined;
}

const listIn = (field: string | undefined): string[] => (field ?? "").split(",").map((name) => name.trim()).filter(Boolean);
/** The names in the `components` line at the top of a page. */
export const componentsOf = (fields: Record<string, string>): string[] => listIn(fields.components);

/** Turns the text of a page into what the page shows, with the examples and option tables in place. */
export const compileArticle = (source: string, { example, api, looks, lookWord, movedTo }: Sources): Article => {
  const { fields, blocks } = parsePage(source);
  if (!fields.title || !fields.description) throw new Error("A page needs a title and a description at the top");
  const entryOf = (name: string): ApiEntry => {
    const entry = api.find((e) => e.name === name);
    if (!entry) throw new Error(`The framework has no "${name}"`);
    return entry;
  };

  const component = (name: string): Block => ({ kind: "component", id: name, component: describeComponent(entryOf(name)) });
  const look = (name: string): LookReference => {
    const found = looks.find((each) => each.name === name);
    if (!found) throw new Error(`A theme knows no component called "${name}"`);
    const words = (kind: "colors" | "parts") => found[kind].map((each) => {
      const word = lookWord?.(name, kind, each);
      if (!word) throw new Error(`Nothing says what ${kind}.${each} of "${name}" is`);
      return { name: each, doc: parseInline(word) };
    });
    return { name, doc: parseInline(found.doc), options: found.options, colors: words("colors"), parts: words("parts") };
  };
  const moved = (name: string): MovedComponent => {
    const page = movedTo?.(name);
    if (!page) throw new Error(`"${name}" has no page on another site`);
    return { name, href: `${page}#${name}`, doc: parseInline(summaryOf(entryOf(name))) };
  };

  return {
    title: fields.title,
    description: fields.description,
    blocks: blocks.flatMap((block): Block[] => {
      if (block.kind !== "directive") return [block];
      switch (block.name) {
        case "components": return componentsOf(fields).map(component);
        case "looks": return [{ kind: "looks", looks: listIn(fields.looks).map(look) }];
        case "moved": return [{ kind: "moved", components: listIn(fields.moved).map(moved) }];
        case "example": {
          const code = example(block.value);
          if (code === undefined) throw new Error(`There is no example "${block.value}"`);
          return [{ kind: "example", id: block.value, tokens: highlight(code.trimEnd(), "ts") }];
        }
        default: throw new Error(`Unknown directive "::${block.name}"`);
      }
    }),
  };
};
