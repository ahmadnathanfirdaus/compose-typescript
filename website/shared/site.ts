import { staticCompositionLocalOf, type Content, type ModifierChain } from "compose-typescript";
import type { PageColumnProps } from "./article/article-page.ts";
import type { NavigationSection, PageLink } from "./navigation.ts";

/** The framework, and its two design systems. */
export type SiteId = "framework" | "ui" | "material";

/** What a site has of its own. The rest of `shared/` is the same for all of them, except for `shared/compose-ui/`. */
export interface Site {
  id: SiteId;
  /** Every page in reading order. */
  sections: NavigationSection[];
  /** The live examples by name, such as "button/variants". */
  examples: Record<string, () => void>;
  /** The title and the column of a page. */
  Page: (p: PageColumnProps, content: Content) => void;
  /** A button without a background, for "Copy" and "Try again". */
  SmallButton: (p: { onClick: () => void; modifier?: ModifierChain }, content: Content) => void;
}

/** Set once in the layout. */
export const LocalSite = staticCompositionLocalOf<Site>(() => { throw new Error("Put the page into the layout of its site."); });

/** The page before and the one after, for the end of a page. */
export const neighboursOf = (sections: NavigationSection[], path: string): { previous?: PageLink; next?: PageLink } => {
  const pages = sections.flatMap((section) => section.pages);
  const at = pages.findIndex((page) => page.path === path);
  return at < 0 ? {} : { previous: pages[at - 1], next: pages[at + 1] };
};
