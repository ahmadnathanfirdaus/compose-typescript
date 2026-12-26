import type { ApiEntry } from "../../plugins/api-reference.ts";
import type { SiteId } from "../site.ts";

/** Whose something is, by where it is imported from. */
export const siteOf = ({ from }: Pick<ApiEntry, "from">): SiteId => {
  const [, folder] = from.split("/");
  return folder === "ui" || folder === "material" ? folder : "framework";
};

/**
 * What a name can mean on a site: first what belongs to the site itself, then everything else. Without this, `Button` on a page about
 * Compose Material would be the one of Compose UI.
 */
export const entriesFor = <E extends Pick<ApiEntry, "from">>(site: SiteId, entries: readonly E[]): E[] => {
  // A design system stands on the framework and knows nothing of the other one.
  const isOf = (wanted: SiteId) => (entry: E) => siteOf(entry) === wanted;
  const order: SiteId[] = site === "framework" ? ["framework", "ui", "material"] : [site, "framework"];
  return order.flatMap((each) => entries.filter(isOf(each)));
};
