import { key, type Content } from "../../runtime/composer.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { Link } from "../../router/link.ts";
import { hiddenPlaces, rememberHiddenCrumbs, useCrumbsCss } from "./fitting-crumbs.ts";

export interface Breadcrumb {
  label: string;
  /** Leave it out for the page that is open, and for a step without a page of its own. */
  href?: string;
}
export interface BreadcrumbState {
  /** The page that is open, which is the last one. */
  isCurrent: boolean;
  index: number;
}

export interface BasicBreadcrumbsProps<T extends Breadcrumb = Breadcrumb> extends WithModifier {
  /** From the start page to the page that is open. */
  items: readonly T[];
  /** Name for screen readers, e.g. "Breadcrumbs". */
  label: string;
  /** Between two of them. Screen readers do not say it. */
  separator: Content;
  /** Stands in for those that do not fit: a button that shows them. */
  more: (hidden: readonly T[]) => void;
  /** At most this many, however much room there is. */
  maxItems?: number;
  /** How many at the start stay when some have to go. They are the last to leave. Default: 1 */
  keepAtStart?: number;
  /** Goes on in another line instead of leaving any out. */
  wraps?: boolean;
  /** Tells search engines about the steps, so they can show them instead of the address. On by default. */
  structuredData?: boolean;
  /** For every link, and for the texts without one. */
  itemModifier?: (item: T, state: BreadcrumbState) => ModifierChain;
}

const TYPES = { list: "https://schema.org/BreadcrumbList", item: "https://schema.org/ListItem" };

/**
 * The way from the start page to this one, on one line. When there is not enough room, the steps in the middle go into `more`, and
 * they stay on the page for search engines.
 */
export const BasicBreadcrumbs = <T extends Breadcrumb>(p: BasicBreadcrumbsProps<T>, content: (item: T, state: BreadcrumbState) => void): void => {
  useCrumbsCss();
  const { items, structuredData = true, itemModifier, wraps = false } = p;
  const last = items.length - 1;
  const keepAtStart = Math.max(1, Math.min(p.keepAtStart ?? 1, last));
  const atLeast = p.maxItems && !wraps ? Math.max(0, items.length - Math.max(1, p.maxItems)) : 0;
  const { hidden, attachment } = rememberHiddenCrumbs(items.map((item) => item.label).join("\n"), Math.min(atLeast, Math.max(0, last)), keepAtStart, wraps);
  const away = new Set(hiddenPlaces(items.length, hidden, keepAtStart));
  const separated = (index: number) => { if (index < last) Element("span", { modifier: SEPARATOR }, p.separator); };

  const Crumb = (item: T, index: number) => {
    const state: BreadcrumbState = { isCurrent: index === last, index };
    const { href, label } = item;
    Element("li", {
      attrs: { "data-k-away": away.has(index) ? "" : null, ...(structuredData && { itemprop: "itemListElement", itemscope: true, itemtype: TYPES.item }) },
    }, () => {
      const m = Modifier.attrs({ "aria-current": state.isCurrent ? "page" : undefined }).then(itemModifier?.(item, state));
      if (href === undefined) Element("span", { modifier: m }, () => content(item, state));
      else Link({ href, modifier: structuredData ? m.attr("itemprop", "item") : m }, () => content(item, state));
      separated(index);
      if (!structuredData) return;
      Element("meta", { modifier: Modifier.attrs({ itemprop: "name", content: label }) });
      Element("meta", { modifier: Modifier.attrs({ itemprop: "position", content: index + 1 }) });
    });
  };

  Element("nav", { modifier: Modifier.attr("aria-label", p.label).then(p.modifier) }, () => {
    Element("ol", {
      modifier: Modifier.attr("role", "list").attach(attachment),
      attrs: { "data-k-crumbs": wraps ? "wrap" : "", ...(structuredData && { itemscope: true, itemtype: TYPES.list }) },
    }, () => {
      items.forEach((item, index) => {
        key(`${index} ${item.href ?? item.label}`, () => Crumb(item, index));
        if (index !== keepAtStart - 1 || items.length < 2) return;
        Element("li", { attrs: { "data-k-more-crumbs": "", "data-k-away": hidden ? null : "" } }, () => {
          p.more(items.filter((_, i) => away.has(i)));
          separated(0);
        });
      });
    });
  });
};
const SEPARATOR = Modifier.css({ display: "inline-flex", "flex-shrink": "0" }).attr("aria-hidden", "true");
