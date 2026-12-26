import { staticCompositionLocalOf } from "compose-typescript";
import type { NavigationSection, PageLink } from "./navigation.ts";

export type SiteId = "framework" | "ui";

/** What the two sites have of their own. Everything else in `shared/` is the same for both. */
export interface Site {
  id: SiteId;
  /** Every page in reading order. */
  sections: NavigationSection[];
  /** The live examples by name, such as "button/variants". */
  examples: Record<string, () => void>;
  /** For the empty search. */
  searchHint: string;
}

/** Set once in the layout. */
export const LocalSite = staticCompositionLocalOf<Site>(() => { throw new Error("Put the page into the layout of its site."); });

/** The page before and the one after, for the end of a page. */
export const neighboursOf = (sections: NavigationSection[], path: string): { previous?: PageLink; next?: PageLink } => {
  const pages = sections.flatMap((section) => section.pages);
  const at = pages.findIndex((page) => page.path === path);
  return at < 0 ? {} : { previous: pages[at - 1], next: pages[at + 1] };
};
