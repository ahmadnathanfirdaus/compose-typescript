/** Every page in reading order. The side navigation, "previous" and "next", and the contents page follow this list. */
export interface PageLink {
  /** Path on the site, which is also the place of its text: "/docs/state" is content/docs/state.md. */
  path: string;
  /** Short name for the navigation. */
  label: string;
}
export interface NavigationSection {
  title: string;
  pages: PageLink[];
}

export const pages = (folder: string, entries: Record<string, string>): PageLink[] =>
  Object.entries(entries).map(([slug, label]) => ({ path: `/${folder}/${slug}`, label }));
