import {
  BasicBreadcrumbs, BasicButton, Element, flushSync, Modifier, mutableStateOf, remember, rememberElementRef, touchTarget, type Breadcrumb, type BreadcrumbState, type Content, type WithModifier,
} from "../../framework.ts";
import { MORE } from "../icon/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { ripple } from "../press/ripple.ts";
import { Colors, createTransition } from "../theme/theme.ts";
import { lightDark, withBlack, withWhite } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";

/** `content` is the color of the links and `current` that of the page that is open. `more` is the button for the steps that are left out. */
export interface BreadcrumbsDefaults extends Look<"content" | "current" | "separator", "link" | "current" | "separator" | "more"> {
  /** More steps than this are shortened to those at the start and at the end. Default: 8 */
  maxItems?: number;
  /** How many of them stay at the start. Default: 1 */
  itemsBeforeCollapse?: number;
  /** How many of them stay at the end. Default: 1 */
  itemsAfterCollapse?: number;
  /** Name of the button that shows all of them. Default: "Show path" */
  expandText?: string;
  /** Between two steps. Default: "/" */
  separator?: string | Content;
  /** When the links have a line below them. Default: "hover" */
  underline?: "always" | "hover" | "none";
}
declare module "../look/customize.ts" {
  interface MaterialComponents { breadcrumbs: BreadcrumbsDefaults }
}
export interface BreadcrumbsProps<T extends Breadcrumb = Breadcrumb> extends WithModifier, BreadcrumbsDefaults {
  /** From the start page to the page that is open, which needs no `href`. `rememberRouteBreadcrumbs` makes them from the address. */
  items: readonly T[];
  /** Name for screen readers. Default: "breadcrumb" */
  contentDescription?: string;
  /** Tells search engines about the steps, so they can show them instead of the address. On by default. */
  structuredData?: boolean;
}

const crumb = Modifier.css({ display: "inline-flex", "min-width": "0" });
/** Not on the link itself, or its ring would be cut off. */
const words = Modifier.css({ overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap" });

/**
 * Where people are on the site, and the way back up:
 *
 *   Breadcrumbs({ items: [{ label: "Shop", href: "/shop" }, { label: "Shoes", href: "/shop/shoes" }, { label: "Sneaker" }] });
 *
 * From the address, with null for a step that has no page:
 *
 *   Breadcrumbs({ items: rememberRouteBreadcrumbs(({ path, isCurrent }) => (isCurrent ? product.name : NAMES[path])) });
 *
 * Where there is no room for all of them, those in the middle go behind a button with three dots, which shows them. They stay on the page
 * for search engines. With content, it draws each step, for one with an icon for example.
 */
export const Breadcrumbs = <T extends Breadcrumb>(props: BreadcrumbsProps<T>, content?: (item: T, state: BreadcrumbState) => void): void => {
  const p: BreadcrumbsProps<T> = { ...props, ...lookFor("breadcrumbs", props) };
  const { items, maxItems = 8, itemsBeforeCollapse = 1, itemsAfterCollapse = 1, separator = "/", underline = "hover", colors = {}, parts = {} } = p;
  const isExpanded = remember(() => mutableStateOf(false));
  const ref = rememberElementRef();
  const expand = () => {
    const first = Math.max(1, itemsBeforeCollapse);
    isExpanded.value = true;
    flushSync();
    // The button is gone, so the focus goes to what took its place.
    ref.current?.querySelectorAll<HTMLElement>("li:not([data-k-more-crumbs])")[first]?.querySelector<HTMLElement>("a[href]")?.focus();
  };
  const isLong = items.length > maxItems;
  BasicBreadcrumbs<T>({
    items, label: p.contentDescription ?? "breadcrumb", structuredData: p.structuredData, wraps: isExpanded.value, keepAtStart: itemsBeforeCollapse, maxItems: isLong ? itemsBeforeCollapse + itemsAfterCollapse : undefined,
    modifier: variantModifier("body1").color(colors.content ?? Colors.textSecondary).ref(ref).overrideWith(lookModifier(p)).overrideWith(p.modifier),
    itemModifier: ({ href }, { isCurrent }) => {
      if (isCurrent) return crumb.color(colors.current ?? colors.content ?? Colors.textPrimary).css({ "text-decoration": "none" }).overrideWith(parts.current);
      if (href === undefined) return crumb.overrideWith(parts.link);
      const link = crumb.color("inherit").css({ "text-decoration-line": underline === "always" ? "underline" : "none" });
      return (underline === "hover" ? link.hover((at) => at.css({ "text-decoration-line": "underline" })) : link).overrideWith(parts.link);
    },
    separator: () => {
      const m = Modifier.css({ display: "flex", margin: "0 8px", "user-select": "none", "-webkit-user-select": "none" });
      const look = (colors.separator ? m.color(colors.separator) : m).overrideWith(parts.separator);
      if (typeof separator === "string") Element("span", { modifier: look, text: separator });
      else Element("span", { modifier: look }, separator);
    },
    more: () => {
      const over = lightDark(Colors.grey200, Colors.grey600);
      const pressed = lightDark(withBlack(Colors.grey200, 12), withWhite(Colors.grey600, 12));
      const look = Modifier.css({ display: "flex", position: "relative", margin: "0 4px", "background-color": lightDark(Colors.grey100, Colors.grey700), cursor: "pointer" }).color(lightDark(Colors.grey700, Colors.grey100)).borderRadius(2)
        .transition(createTransition("background-color", { duration: "shortest" })).hover((at) => at.css({ "background-color": over })).focus((at) => at.css({ "background-color": over })).active((at) => at.css({ "background-color": pressed }));
      BasicButton({ contentDescription: p.expandText ?? "Show path", onClick: expand, modifier: look.then(ripple()).then(touchTarget()).overrideWith(parts.more) }, () => SvgIcon(MORE, { modifier: Modifier.width(24).height(16) }));
    },
  }, (item, state) => {
    if (content) Element("span", { modifier: words }, () => InheritText(() => content(item, state)));
    else Element("span", { modifier: words, text: item.label });
  });
};
