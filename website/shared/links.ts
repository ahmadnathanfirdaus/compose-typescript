import type { SiteId } from "./site.ts";

/**
 * Both sites are served from one place: the framework at its root, and Compose UI in the folder `ui`. A text says
 * `ui:/components/button` or `framework:/docs/state` for a page of the other site, wherever the two are published.
 */
const OTHER_SITE = /^(ui|framework):(?=\/)/;
const { BASE_URL, VITE_SITE_ID } = import.meta.env;
const ROOT = VITE_SITE_ID === "ui" ? BASE_URL.replace(/ui\/$/, "") : BASE_URL;

export const isOtherSite = (href: string): boolean => OTHER_SITE.test(href);

/** The address of a page of either site, for a plain <a>: the router only knows the pages of its own site. */
export const addressOn = (site: SiteId, path: string): string => `${ROOT}${site === "ui" ? "ui/" : ""}${path.slice(1)}`;

export const addressOf = (href: string): string => {
  const site = OTHER_SITE.exec(href)?.[1] as SiteId | undefined;
  return site ? addressOn(site, href.slice(site.length + 1)) : href;
};
