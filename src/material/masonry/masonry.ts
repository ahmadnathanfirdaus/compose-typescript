import { StaggeredGrid, type StaggeredGridProps } from "../../framework.ts";
import { gapOf, type Responsive } from "../layout/responsive.ts";
import { lookFor } from "../look/customize.ts";

export interface MasonryDefaults {
  /** How many columns, also per width of the screen: `{ xs: 1, md: 3 }`. Default: 4 */
  columns?: Responsive<number>;
  /** Room between the things in it: a number counts steps of 8px, and a string is any CSS length. Default: 1 */
  spacing?: number | string;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { masonry: MasonryDefaults }
}
export interface MasonryProps<T> extends MasonryDefaults, Pick<StaggeredGridProps<T>, "items" | "itemKey" | "modifier"> {
  /** What these things are, for screen readers. */
  contentDescription?: string;
}

/**
 * Things of different heights in columns, without holes between them: `Masonry({ items: photos, columns: { xs: 2, md: 4 } }, (photo) => Paper(...))`.
 * They go down the first column and then down the next one, which is also their order for the keyboard. The browser does all of it, so
 * it is right in the exported HTML as well.
 */
export const Masonry = <T>(props: MasonryProps<T>, content: (item: T, index: number) => void): void => {
  const p = { ...props, ...lookFor("masonry", props) };
  const { columns = 4, spacing = 1 } = p;
  const { xs = 1, ...wider } = typeof columns === "object" ? columns : { xs: columns };
  StaggeredGrid({ items: p.items, itemKey: p.itemKey, columns: { base: xs, ...wider }, gap: gapOf(spacing), label: p.contentDescription, modifier: p.modifier }, content);
};
