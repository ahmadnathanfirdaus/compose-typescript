import { widgetCss, Modifier, Element, type Content, type TagName, type WithModifier, type TextStyle } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, Elevation, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import { barColors, containerOf } from "./bar-look.ts";
import { barScroll } from "./scroll-behavior.ts";

/** `scrolled` is the color of the bar once content passes under it, and `border` the line below it. `textStyle` is for the title. */
export interface TopAppBarLook extends Look<"container" | "content" | "border" | "scrolled", "title" | "navigationIcon" | "actions"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { topAppBar: TopAppBarLook }
}

export type TopAppBarVariant = "small" | "centerAligned" | "medium" | "large";
/**
 * - "none": scrolls away with the page
 * - "pinned": stays in view
 * - "enterAlways": leaves while scrolling down and returns while scrolling up
 * - "exitUntilCollapsed": the large title scrolls away and moves into the bar, which stays
 */
export type TopAppBarScrollBehavior = "none" | "pinned" | "enterAlways" | "exitUntilCollapsed";

export interface TopAppBarProps extends WithModifier, TopAppBarLook {
  /** Text, or for the small and center aligned bars anything else, such as a search field or tabs. */
  title: string | Content;
  /** Tag of a text title. "h1" by default; use "span" when the page has a heading of its own. */
  titleAs?: TagName;
  /** The same as `textStyle`. */
  titleStyle?: TextStyle;
  /** At the start: a menu or back button, or a logo. */
  navigationIcon?: Content;
  /** Buttons at the end. */
  actions?: Content;
  variant?: TopAppBarVariant;
  /** "exitUntilCollapsed" for medium and large, "pinned" for the others. */
  scrollBehavior?: TopAppBarScrollBehavior;
  /** The same as `colors.container`. */
  color?: string;
  /** The same as `colors.content`. */
  contentColor?: string;
  /** The same as `colors.scrolled`. */
  scrolledColor?: string;
}

/** Height of the row with the large title, in rem, so it grows with the text size someone chose. */
const EXTRA = { medium: 3, large: 5.5 } as const;
const REM = 16;

const timeline = (rule: string, range: string) => `${rule};animation-timeline:scroll(nearest);animation-range:${range}`;
const useTopAppBarCss = widgetCss("top-app-bar", [
  `@keyframes k-bar-fill{to{background-color:var(--k-bar-scrolled);box-shadow:${Elevation.level2}}}`,
  "@keyframes k-bar-title{to{opacity:1}}",
  "[data-k-bar-title]{opacity:0;transition:opacity var(--ui-motion-fast)}",
  `@supports (animation-timeline:scroll()){` +
    `[data-k-bar=top]{${timeline("animation:k-bar-fill linear both", "0px var(--k-bar-range)")}}` +
    `[data-k-bar-title]{${timeline("animation:k-bar-title linear both", "calc(var(--k-bar-range)*.6) var(--k-bar-range)")}}}`,
  // Important, because the color of the bar is an atomic class. An animation does not need that.
  `@supports not (animation-timeline:scroll()){[data-k-bar=top][data-k-scrolled]{background-color:var(--k-bar-scrolled)!important;box-shadow:${Elevation.level2}}[data-k-scrolled] [data-k-bar-title]{opacity:1}}`,
]);

/** The line below the bar is part of its height. */
const HEIGHT = "calc(var(--k-top-bar-height, 64px) - 1px)";

/**
 * The bar at the top of a page, a <header>. It lies flat, and stands above the page once content passes under it. In a Scaffold its height is `topBarHeight`.
 * It shrinks and changes color with CSS alone where the browser can; elsewhere a scroll listener switches between the two looks.
 */
export const TopAppBar = (props: TopAppBarProps): void => {
  const p = { ...props, ...lookFor("topAppBar", props) };
  const { title, variant = "small", navigationIcon, actions, titleAs = "h1", colors = {}, parts = {} } = p;
  const extra = variant === "medium" || variant === "large" ? EXTRA[variant] : 0;
  const behavior = p.scrollBehavior ?? (extra ? "exitUntilCollapsed" : "pinned");
  const collapses = extra > 0 && behavior === "exitUntilCollapsed";
  useTopAppBarCss();

  const titleOf = (style: TextStyle, as: TagName) => {
    if (typeof title === "string") Text(title, { as, style: p.titleStyle ?? { ...style, ...p.textStyle }, softWrap: false, overflow: "ellipsis", modifier: parts.title });
    else title();
  };

  let bar = Modifier.fillMaxWidth().zIndex(40).then(barColors(p, Colors.surface)).css({ "flex-shrink": "0", "border-bottom": `1px solid ${colors.border ?? Colors.outline}` });
  if (behavior !== "none") {
    bar = bar.position("sticky", { top: collapses ? `-${extra}rem` : 0 })
      .css({ "--k-bar-scrolled": p.scrolledColor ?? colors.scrolled ?? containerOf(p, Colors.surface), "--k-bar-range": collapses ? `${extra}rem` : "24px" })
      .attr("data-k-bar", "top")
      .then(barScroll("top", { hide: behavior === "enterAlways", threshold: collapses ? extra * REM * 0.8 : 8 }));
  }

  Element("header", { modifier: bar.overrideWith(lookModifier({ shape: p.shape })).overrideWith(p.modifier) }, () => {
    Element("div", {
      modifier: Modifier
        .css({
          display: "grid", "align-items": "center", "column-gap": "8px", "box-sizing": "content-box", "padding-inline": "12px",
          height: HEIGHT,
          // The sides are as wide as each other when there is room, which keeps the title in the middle of the bar.
          "grid-template-columns": variant === "centerAligned"
            ? "minmax(max-content, 1fr) minmax(0, auto) minmax(max-content, 1fr)" : "auto minmax(0, 1fr) auto",
        })
        .padding({ top: "env(safe-area-inset-top)" })
        // Stays while the rest of the bar scrolls out, and covers the large title that passes under it.
        .css(collapses ? { position: "sticky", top: "0", "z-index": "1", background: "inherit" } : {})
        .overrideWith(lookModifier({ contentPadding: p.contentPadding })),
    }, () => {
      const side = Modifier.css({ display: "flex", "align-items": "center", gap: "4px", "min-width": "0" });
      Element("div", { modifier: side.overrideWith(parts.navigationIcon) }, navigationIcon);
      Element("div", {
        modifier: (collapses ? Modifier.attrs({ "data-k-bar-title": "", "aria-hidden": "true" }) : Modifier).css({ "min-width": "0" }),
      }, extra && (!collapses || typeof title !== "string") ? undefined : () => titleOf(Typography.title, collapses ? "span" : titleAs));
      Element("div", { modifier: side.css({ "justify-content": "flex-end" }).overrideWith(parts.actions) }, actions);
    });
    if (extra) {
      Element("div", {
        modifier: Modifier.height(`${extra}rem`).padding({ horizontal: 16, bottom: variant === "large" ? 16 : 10 }).css({ display: "grid", "align-items": "end" }),
      }, () => titleOf(variant === "large" ? Typography.headline : Typography.headlineSmall, titleAs));
    }
  });
};
