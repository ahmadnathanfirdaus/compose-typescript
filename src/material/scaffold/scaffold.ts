import { Element, Modifier, px, widgetCss, type Content, type ModifierChain, type Size, type WithModifier } from "../../framework.ts";
import { BAR_HEIGHT, barHeight } from "../app-bar/toolbar.ts";
import { DRAWER_TOP } from "../drawer/drawer.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { paperModifier } from "../paper/paper.ts";
import { spacing, ZIndex } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";
import { variantModifier } from "../typography/typography.ts";

/** `contentPadding` is around the content. */
export interface ScaffoldDefaults extends Look<"container" | "content", "content" | "skipLink"> {
  /** "belowAppBar" lets the bar go over the whole width, and "fullHeight" starts the drawer at the top of the screen. Default: "belowAppBar" */
  drawerPlacement?: "belowAppBar" | "fullHeight";
  /** Text of the link that lets people with a keyboard jump over the menu, e.g. "Skip to content". It shows with the focus. */
  skipLinkLabel?: string;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { scaffold: ScaffoldDefaults }
}
export interface ScaffoldProps extends WithModifier, ScaffoldDefaults {
  /** An AppBar with `position: "sticky"`. */
  appBar?: Content;
  /** How high it is, where it is not a regular Toolbar. The drawer starts below it, and links to a heading stop there. */
  appBarHeight?: Size;
  /** A Drawer of any variant. */
  drawer?: Content;
  /** A BottomNavigation, or an AppBar with `position: "static"`. It stays at the bottom of the screen. */
  bottomBar?: Content;
  /** A Fab or a SpeedDial, at the end and above the bar at the bottom. */
  floatingActionButton?: Content;
  /** Default: "main". Take "div" for a scaffold inside of a page that already has one. */
  contentAs?: "main" | "div" | "section";
  /** The `id` of the content, which the skip link leads to. Default: "main" */
  contentId?: string;
}

const useScaffoldCss = widgetCss("material-scaffold", [
  // A heading or a field that is scrolled to must not end up under the bars.
  `[data-m-content],[data-m-content] [id],[data-m-content] :focus-visible{scroll-margin-block:calc(var(${BAR_HEIGHT}) + 8px) 72px}`,
  "[data-m-floating-button]>*{pointer-events:auto}",
]);

const SkipLink = (label: string, target: string, own?: ModifierChain): void => {
  const look = variantModifier("button").then(paperModifier({ elevation: 6 })).css({ position: "fixed", top: "0", "inset-inline-start": "16px", translate: "0 -200%", "z-index": "1500", padding: "12px 16px", "text-decoration": "none" }).focus((at) => at.css({ translate: "0 16px" }));
  Element("a", { modifier: look.overrideWith(own), attrs: { href: `#${target}` }, text: label });
};

/**
 * Puts a page together: an app bar, a menu at the side, the content in a `<main>`, and a bar at the bottom.
 *
 *   Scaffold({
 *     skipLinkLabel: "Skip to content", contentPadding: 24,
 *     appBar: () => AppBar({ position: "sticky" }, () => Toolbar(() => Typography("Shop", { variant: "h6", as: "span" }))),
 *     drawer: () => Drawer({ variant: "persistent", open: isOpen.value, contentDescription: "Main menu" }, () => Menu()),
 *   }, () => Orders());
 *
 * The page itself scrolls and not a box in it, so the back button, pull to refresh, and the address bar of phones work as usual. Material UI
 * has nothing like it, and every page can do without: the bars and drawers are complete by themselves.
 */
export const Scaffold = (props: ScaffoldProps, content: Content): void => {
  const p = { ...props, ...lookFor("scaffold", props) };
  const { appBar, appBarHeight, drawer, bottomBar, floatingActionButton: fab, contentId = "main", drawerPlacement = "belowAppBar", colors = {}, parts = {} } = p;
  const isBelow = drawerPlacement === "belowAppBar";
  useScaffoldCss();
  const height = !appBar ? Modifier.css({ [BAR_HEIGHT]: "0px" }) : appBarHeight === undefined ? barHeight() : Modifier.css({ [BAR_HEIGHT]: px(appBarHeight) });
  // "clip", because a drawer that is closed lies outside, and "hidden" would keep the bars from sticking.
  let m = Modifier.css({ display: "flex", "flex-direction": isBelow ? "column" : "row", "min-height": "100dvh", "overflow-x": "clip", [DRAWER_TOP]: isBelow ? `var(${BAR_HEIGHT})` : "0px" }).then(height);
  if (colors.container) m = m.css({ "background-color": colors.container });
  const text = colors.content ?? (colors.container && contrastTextOn(colors.container));
  if (text) m = m.color(text);

  const main = () => Element(p.contentAs ?? "main", {
    modifier: Modifier.css({ flex: "1 0 auto", "min-width": "0", outline: "none", "box-sizing": "border-box" }).attrs({ "data-m-content": "", id: contentId, tabindex: -1 })
      .overrideWith(lookModifier({ contentPadding: p.contentPadding })).overrideWith(parts.content),
  }, content);
  const bottom = () => {
    if (!bottomBar && !fab) return;
    Element("div", { modifier: Modifier.css({ position: "sticky", bottom: "0", "z-index": ZIndex.appBar, "flex-shrink": "0" }) }, () => {
      const above = Modifier.css({ position: "absolute", bottom: "100%", "inset-inline": "0", display: "flex", "justify-content": "flex-end", "align-items": "flex-end", "pointer-events": "none" }).padding(spacing(2)).attr("data-m-floating-button", "");
      if (fab) Element("div", { modifier: above }, fab);
      bottomBar?.();
    });
  };
  const column = Modifier.css({ display: "flex", "flex-direction": "column", flex: "1 1 0", "min-width": "0" });

  Element("div", { modifier: m.overrideWith(lookModifier({ textStyle: p.textStyle })).overrideWith(p.modifier) }, () => {
    if (p.skipLinkLabel) SkipLink(p.skipLinkLabel, contentId, parts.skipLink);
    if (isBelow) appBar?.();
    else drawer?.();
    const page = () => {
      if (!isBelow) appBar?.();
      main();
      bottom();
    };
    if (!isBelow) return Element("div", { modifier: column }, page);
    Element("div", { modifier: Modifier.css({ display: "flex", flex: "1 0 auto", "align-items": "stretch" }) }, () => {
      drawer?.();
      Element("div", { modifier: column }, page);
    });
  });
};
