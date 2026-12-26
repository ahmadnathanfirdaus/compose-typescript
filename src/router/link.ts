import type { Content } from "../runtime/composer.ts";
import { Modifier } from "../style/modifier.ts";
import { Element, type WithModifier } from "../foundation/element.ts";
import { prefetchWhenVisible, savesData } from "./link-prefetch.ts";
import { LocalRouter } from "./router.ts";
import { isScriptAddress } from "./urls.ts";

export interface LinkProps extends WithModifier {
  /** Path within the site ("/services"), an anchor ("#contact"), or an external URL. */
  href: string;
  /** Switch language. Defaults to the language of this page. */
  locale?: string;
  newTab?: boolean;
  /** Name for screen readers when the content is not text. */
  contentDescription?: string;
  onClick?: () => void;
}

/** Of the theme, from `page: { link: "primary" }`, or what the browser uses. */
const LINK_COLOR = "var(--k-link,revert)";

/** A real <a>: works without JS and can be opened in a new tab. */
export const Link = (props: LinkProps, content: Content): void => {
  const router = LocalRouter.current;
  if (isScriptAddress(props.href)) throw new Error("Link does not accept a javascript: href");
  const internal = props.href.startsWith("/") && !props.href.startsWith("//");
  const match = router.match;
  const [target, query] = props.href.split("#")[0].split("?");
  // A link with a query, such as a tab, is only current while the address has the same values.
  const isCurrent = internal && target === match.path && (props.locale ?? match.locale) === match.locale &&
    [...new URLSearchParams(query)].every(([name, value]) => router.query(name) === value);
  const modifier = Modifier.color(LINK_COLOR).then(props.modifier);
  // Tabs know better: "/budi" matches "/budi?tab=about" too, but only one of them is open.
  const isMarked = isCurrent && modifier.toProps().attrs["aria-current"] !== "false";

  const prefetch = (e: { currentTarget: HTMLAnchorElement }) => {
    if (!savesData()) router.prefetch(e.currentTarget.href);
  };

  Element("a", {
    modifier: internal && router.hasLazyPages ? modifier.attach(prefetchWhenVisible(router)) : modifier,
    attrs: {
      href: router.href(props.href, props.locale),
      hreflang: props.locale,
      target: props.newTab ? "_blank" : null,
      rel: props.newTab ? "noopener" : null,
      ...(isMarked && { "aria-current": "page" }),
      "aria-label": props.contentDescription,
    },
    on: {
      ...(internal && { pointerenter: prefetch, focus: prefetch }),
      click: (e) => {
        props.onClick?.();
        const a = e.currentTarget;
        const modified = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
        if (e.defaultPrevented || modified || !internal || a.target === "_blank" || a.origin !== location.origin) return;
        e.preventDefault();
        router.navigate(a.href);
      },
    },
  }, content);
};
