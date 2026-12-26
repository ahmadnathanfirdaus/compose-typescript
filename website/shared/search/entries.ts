import type { ApiEntry } from "../../plugins/api-reference.ts";
import { plainText, type Article } from "../content/blocks.ts";
import type { SiteId } from "../site.ts";

/** One part of a page that can be found: the page itself, or the text below one heading. */
export interface SearchEntry {
  /** Address, with the heading: "/docs/state#effects". */
  href: string;
  page: string;
  /** Empty for the start of a page. */
  heading: string;
  text: string;
  /** Names of options, which people search for but which would only be noise in a result. */
  names?: string;
  /** For a page of another site. */
  site?: SiteId;
}

/** Splits a page at its headings, so a result can go to the right place on it. */
export const entriesOf = (path: string, article: Article, api: readonly ApiEntry[]): SearchEntry[] => {
  const entries: SearchEntry[] = [{ href: path, page: article.title, heading: "", text: article.description }];
  const add = (text: string) => {
    const entry = entries.at(-1)!;
    entry.text = `${entry.text} ${text}`.trim();
  };
  for (const block of article.blocks) {
    switch (block.kind) {
      case "heading": entries.push({ href: `${path}#${block.id}`, page: article.title, heading: block.text, text: "" }); break;
      case "component": {
        const { name, doc, tables } = block.component;
        const texts = doc.flatMap((part) => (part.kind === "text" ? [plainText(part.content)] : []));
        entries.push({
          href: `${path}#${name}`, page: article.title, heading: name, text: texts.join(" "),
          names: tables.flatMap((table) => table.rows.map((row) => row.name)).join(" "),
        });
        break;
      }
      case "text":
      case "note": add(plainText(block.content)); break;
      case "list": add(block.items.map(plainText).join(". ")); break;
      case "advice": add([...block.dos, ...block.donts].map(plainText).join(". ")); break;
      // Found by the names of the component. What the colors and parts are is the same on many pages.
      case "looks": {
        const entry = entries.at(-1)!;
        entry.names = [entry.names, ...block.looks.flatMap((look) => [look.name, ...look.parts.map((part) => part.name)])].filter(Boolean).join(" ");
        break;
      }
      case "table": add(block.rows.map((row) => row.map(plainText).join(": ")).join(". ")); break;
      // Names of functions are often only in the code, so those are kept and the rest is not.
      case "code": {
        const names = new Set(block.tokens.flatMap(([, text]) => text.match(/[A-Za-z]\w{3,}/g) ?? []));
        const known = api.filter((entry) => names.has(entry.name)).map((entry) => entry.name);
        const entry = entries.at(-1)!;
        if (known.length) entry.names = [entry.names, ...known].filter(Boolean).join(" ");
      }
    }
  }
  return entries;
};
