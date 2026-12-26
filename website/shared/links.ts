import { FOLDERS } from "./folders.ts";
import type { SiteId } from "./site.ts";

/**
 * All sites are served from one place: the framework at its root, and each design system in a folder. A text says
 * `ui:/components/button`, `material:/components/button`, or `framework:/docs/state` for a page of another site, wherever they
 * are published.
 */
const OTHER_SITE = /^(ui|material|framework):(?=\/)/;
const { BASE_URL, VITE_SITE_ID } = import.meta.env;
const ROOT = BASE_URL.slice(0, BASE_URL.length - FOLDERS[VITE_SITE_ID].length);

export const isOtherSite = (href: string): boolean => OTHER_SITE.test(href);

/** The address of a page of any site, for a plain <a>: the router only knows the pages of its own site. */
const addressOn = (site: SiteId, path: string): string => `${ROOT}${FOLDERS[site]}${path.slice(1)}`;

export const addressOf = (href: string): string => {
  const site = OTHER_SITE.exec(href)?.[1] as SiteId | undefined;
  return site ? addressOn(site, href.slice(site.length + 1)) : href;
};
