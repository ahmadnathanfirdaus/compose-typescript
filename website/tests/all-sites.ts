import { readFileSync } from "node:fs";
import type { Block, Inline } from "../shared/content/blocks.ts";
import { parsePage } from "../shared/content/markdown.ts";
import type { SiteId } from "../shared/site.ts";
import { library as material } from "../material/src/library.ts";
import { library as framework } from "../src/library.ts";
import { library as ui } from "../ui/src/library.ts";
import { pathsOf, SITES } from "../plugins/sites.ts";

/** Pages that are made of code, with the ids that a link can lead to. */
const OF_CODE: Record<SiteId, Record<string, string[]>> = {
  framework: { "/": [], "/contents": [], "/components": [] },
  ui: { "/": [], "/contents": [], "/components": [], "/theme": [], "/tokens": ["colors", "contrast", "text", "corners", "spacing", "heights-and-density", "depth", "motion"] },
  material: { "/": [], "/contents": [], "/components": [], "/theme": [] },
};
export const LIBRARIES = { framework, ui, material };
export const SITE_IDS = ["framework", "ui", "material"] as const satisfies SiteId[];

export const ofCode = (site: SiteId) => OF_CODE[site];
/** Pages of the navigation that have a text file. */
export const textPaths = (site: SiteId): string[] => pathsOf(SITES[site]).filter((path) => !(path in OF_CODE[site]));
export const ALL_TEXTS = SITE_IDS.flatMap((site) => textPaths(site).map((path) => [site, path] as const));

export const textOf = (site: SiteId, path: string): string => readFileSync(`${SITES[site].root}content${path}.md`, "utf8");
export const fieldsOf = (site: SiteId, path: string) => parsePage(textOf(site, path)).fields;

export const linksIn = (blocks: readonly Block[]): string[] => {
  const inLine = (content: readonly Inline[]) => content.flatMap((part) => (typeof part === "object" && part.kind === "link" ? [part.href] : []));
  return blocks.flatMap((block) => {
    switch (block.kind) {
      case "text":
      case "note": return inLine(block.content);
      case "list": return block.items.flatMap(inLine);
      case "table": return [...block.head, ...block.rows.flat()].flatMap(inLine);
      case "advice": return [...block.dos, ...block.donts].flatMap(inLine);
      case "moved": return block.components.map((component) => component.href);
      default: return [];
    }
  });
};
