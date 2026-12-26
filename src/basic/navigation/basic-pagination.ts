import type { Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { LocalRouter } from "../../router/router.ts";
import { pressReset } from "../choice/press-reset.ts";

export interface BasicPaginationProps extends WithModifier {
  /** Name of the whole control, e.g. "Pages of the listing table". */
  label: string;
  /** Starts at 1. */
  page: number;
  /** pageCountOf(totalItems, pageSize) works it out. */
  pageCount: number;
  /** Address per page. Makes every number a real link, which also works in a new tab and before the script has loaded. */
  hrefFor?: (page: number) => string;
  /** For pages that are not in the address. Not called when there are links. */
  onPageChange?: (page: number) => void;
  /** false switches all of them off, e.g. while a page is loading. */
  enabled?: boolean;
  /** For the list with the pages. `modifier` is for the <nav> around it. */
  listModifier?: ModifierChain;
}
const LocalPagination = compositionLocalOf<BasicPaginationProps>(() => {
  throw new Error("BasicPage has to be inside a BasicPagination.");
});

const LIST = Modifier.css({ display: "flex", "align-items": "center" }).attr("role", "list");

/**
 * The pages of a list, without a look. pageSlots() says which numbers to show, and BasicPage() is one of them, or an arrow:
 *
 *   BasicPagination({ label: "Pages", page, pageCount, onPageChange }, () => {
 *     BasicPage({ to: "previous", label: "Previous page" }, () => Icon(LEFT));
 *     pageSlots(page, pageCount).forEach((slot, i) => key(slot === "gap" ? `gap ${i}` : slot, () => {
 *       if (slot === "gap") Element("li", { attrs: { "aria-hidden": "true" }, text: "…" });
 *       else BasicPage({ to: slot, label: `Page ${slot}` }, () => BasicText(String(slot)));
 *     }));
 *     BasicPage({ to: "next", label: "Next page" }, () => Icon(RIGHT));
 *   });
 */
export const BasicPagination = (p: BasicPaginationProps, content: Content): void => {
  Element("nav", { modifier: Modifier.semantics(p.label).then(p.modifier) }, () => {
    Element("ul", { modifier: LIST.then(p.listModifier) }, () => CompositionLocalProvider([LocalPagination.provides(p)], content));
  });
};

export type PageStep = "first" | "previous" | "next" | "last";
export interface PageState {
  /** The page that is open. */
  isCurrent: boolean;
  /** false for an arrow with nothing behind it, and while all of them are switched off. */
  isEnabled: boolean;
}
export interface BasicPageProps extends WithModifier {
  /** A page, or a step from the one that is open. */
  to: number | PageStep;
  /** For screen readers, e.g. "Page 3". */
  label: string;
  /** For the <li> around the button or link. */
  itemModifier?: ModifierChain;
}

const placeOf = (to: number | PageStep, page: number, pageCount: number): number | null => {
  if (typeof to === "number") return to;
  const place = { first: 1, previous: page - 1, next: page + 1, last: pageCount }[to];
  return place >= 1 && place <= pageCount && place !== page ? place : null;
};

/** One page of a BasicPagination: a link, or a button without addresses. */
export const BasicPage = (p: BasicPageProps, content: (state: PageState) => void): void => {
  const { page: open, pageCount, hrefFor, onPageChange, enabled = true } = LocalPagination.current;
  const page = Math.min(pageCount, Math.max(1, open));
  const to = enabled ? placeOf(p.to, page, pageCount) : null;
  const isCurrent = p.to === page;
  const attrs = { "aria-label": p.label, "aria-current": isCurrent ? "page" : null, "aria-disabled": to === null ? "true" : null } as const;
  const modifier = pressReset().then(p.modifier);
  const inside = () => content({ isCurrent, isEnabled: to !== null });

  Element("li", { modifier: p.itemModifier }, () => {
    if (hrefFor) return PageLink(to === null ? null : hrefFor(to), modifier, attrs, inside);
    // Not `disabled`: the button for the next page would lose the focus on the last one.
    Element("button", {
      modifier, attrs: { type: "button", ...attrs },
      on: { click: () => { if (to !== null && !isCurrent) onPageChange?.(to); } },
    }, inside);
  });
};

const PageLink = (path: string | null, modifier: ModifierChain, attrs: Record<`aria-${string}`, string | null>, content: Content): void => {
  const router = LocalRouter.current;
  Element("a", {
    modifier,
    // Without an address it is no longer a stop for Tab, but it can keep the focus it had.
    attrs: { href: path === null ? null : router.href(path), role: path === null ? "link" : null, tabindex: path === null ? -1 : null, ...attrs },
    on: {
      click: (e) => {
        if (path === null || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        router.navigate(e.currentTarget.href);
      },
    },
  }, content);
};
