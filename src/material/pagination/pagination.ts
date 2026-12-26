import { BasicPagination, CompositionLocalProvider, key, Modifier, pageSlots, type PageStep, type WithModifier } from "../../framework.ts";
import { lookFor, provideLooks } from "../look/customize.ts";
import { LocalItems, PaginationItem, type PaginationItemDefaults } from "./pagination-item.ts";

export type { PageStep } from "../../framework.ts";
/** Says for people who cannot see it what a number or an arrow does. */
export type PageLabel = (to: number | PageStep, isSelected: boolean) => string;
const ENGLISH: PageLabel = (to, isSelected) => (typeof to === "number" ? `${isSelected ? "" : "Go to "}page ${to}` : `Go to ${to} page`);

/** What the items look like can be said here for all of them. */
export interface PaginationDefaults extends PaginationItemDefaults {
  /** How many pages there are on both sides of the one that is open. Default: 1 */
  siblingCount?: number;
  /** How many there are at both ends. Default: 1 */
  boundaryCount?: number;
  /** An arrow to the first page. */
  showFirstButton?: boolean;
  /** An arrow to the last page. */
  showLastButton?: boolean;
  /** No arrow to the page before. */
  hidePrevButton?: boolean;
  /** No arrow to the next page. */
  hideNextButton?: boolean;
  /** Default: "Go to page 3", "page 3" for the one that is open, and "Go to next page" */
  pageLabel?: PageLabel;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { pagination: PaginationDefaults }
}
export interface PaginationProps extends WithModifier, PaginationDefaults {
  /** The page that is open. The first one is 1. */
  page: number;
  /** How many pages there are. `pageCountOf(items, pageSize)` works it out. */
  count: number;
  /** For pages that are not in the address. Not called when there are links. */
  onPageChange?: (page: number) => void;
  /** Address per page. Makes every number a real link, which also works in a new tab and before the script has loaded. */
  hrefFor?: (page: number) => string;
  /** false switches all of it off, e.g. while a page is loading. */
  enabled?: boolean;
  /** Its name for screen readers. Default: "pagination navigation" */
  contentDescription?: string;
}
export type PaginationPlace = number | PageStep | "gap";

/**
 * The pages of a list: `Pagination({ page: page.value, count: 10, onPageChange: (next) => { page.value = next; } })`. With content it
 * draws every place itself, for other icons for example:
 *
 *   Pagination({ page, count: 10, hrefFor }, (to) => PaginationItem({ to }, to === "next" ? () => Typography("Next") : undefined));
 */
export const Pagination = (props: PaginationProps, content: (to: PaginationPlace) => void = (to) => PaginationItem({ to })): void => {
  const p = { ...props, ...lookFor("pagination", props) };
  const { page, count, enabled = true, pageLabel = ENGLISH, variant, shape, size, color, disableRipple, textStyle, contentPadding, colors, parts } = p;
  const pageCount = Math.max(1, count);
  const open = Math.min(pageCount, Math.max(1, page));
  const place = (to: PaginationPlace, name: PaginationPlace | string = to) => key(name, () => content(to));
  BasicPagination({
    label: p.contentDescription ?? "pagination navigation", page: open, pageCount, onPageChange: p.onPageChange, hrefFor: p.hrefFor, enabled, modifier: p.modifier,
    listModifier: Modifier.css({ "flex-wrap": "wrap", padding: "0", margin: "0", "list-style": "none" }),
  }, () => CompositionLocalProvider([LocalItems.provides({ page: open, enabled, labelOf: pageLabel })], () => {
    provideLooks({ paginationItem: { variant, shape, size, color, disableRipple, textStyle, contentPadding, colors, parts } }, () => {
      if (p.showFirstButton) place("first");
      if (!p.hidePrevButton) place("previous");
      pageSlots(open, pageCount, p.siblingCount, p.boundaryCount).forEach((slot, i) => place(slot, slot === "gap" ? `gap ${i}` : slot));
      if (!p.hideNextButton) place("next");
      if (p.showLastButton) place("last");
    });
  }));
};
