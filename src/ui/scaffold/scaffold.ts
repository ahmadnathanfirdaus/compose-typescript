import { widgetCss, Modifier, px, Element, type Content, type ModifierChain, type Size, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { raised } from "../look/relief.ts";
import { Colors, Spacing } from "../theme/theme.ts";
import { barColors } from "./bar-look.ts";
import { scrollerOf } from "./scroll-behavior.ts";

export interface ScaffoldLook extends Look<"container" | "content", "content" | "skipLink"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { scaffold: ScaffoldLook }
}

export interface ScaffoldProps extends WithModifier, ScaffoldLook {
  /** TopAppBar(), or a sticky header of your own. */
  topBar?: Content;
  /** NavigationBar() or BottomAppBar(). */
  bottomBar?: Content;
  /** NavigationRail(). */
  navigationRail?: Content;
  /** PermanentNavigationDrawer() or DismissibleNavigationDrawer(). A modal one can go anywhere. */
  drawer?: Content;
  floatingActionButton?: Content;
  floatingActionButtonPosition?: "start" | "center" | "end";
  /** SnackbarHost(state, { modifier: ScaffoldDefaults.snackbar }), so messages show above the bottom bar. */
  snackbarHost?: Content;
  /** Height of the top bar without the safe area. TopAppBar follows it, and side menus and links to a heading need it. */
  topBarHeight?: Size;
  bottomBarHeight?: Size;
  /** Whether the menu at the side takes the full height or starts below the top bar. */
  sidePlacement?: "fullHeight" | "belowTopBar";
  /** Text of the link that lets keyboard users jump over the menu, e.g. "Skip to content". Shown on focus. */
  skipLinkLabel?: string;
  /** The same as `colors.container`. */
  color?: string;
  /** The same as `colors.content`. */
  contentColor?: string;
  /** "main" by default. Use "div" for a scaffold inside a page that already has one. */
  contentAs?: "main" | "div" | "section";
  contentId?: string;
  /** The same as `parts.content`. */
  contentModifier?: ModifierChain;
}

const useScaffoldCss = widgetCss("scaffold", [
  // A heading or field that is scrolled to must not end up under the bars.
  "[data-k-content],[data-k-content] [id],[data-k-content] :focus-visible{scroll-margin-block:calc(var(--k-top-bar-height) + env(safe-area-inset-top) + 8px) 8px}",
  "[data-k-fab]>*{pointer-events:auto}",
  // They are always in view. The room that is kept free for them must not count for themselves, or the page scrolls.
  "[data-k-bottom] *{scroll-margin-bottom:calc(-1px * var(--k-bottom-room, 0))}",
]);

export const ScaffoldDefaults = {
  /** For the modifier of SnackbarHost: keeps messages above the bottom bar and the floating button. */
  snackbar: Modifier.css({ bottom: "calc(var(--k-floating-inset, 0px) + 16px)" }),
};

/**
 * Tells messages and scrolling how much room is taken at the bottom. A bar can be hidden at some widths, so it is measured.
 * Scroll padding rather than a margin on what is scrolled to: in a text area, browsers only keep the line with the caret in view.
 */
const reportHeight = (el: HTMLElement): (() => void) | void => {
  const root = el.closest<HTMLElement>("[data-k-scaffold]");
  if (!root || typeof ResizeObserver === "undefined") return;
  const button = el.querySelector<HTMLElement>("[data-k-fab]");
  const scroller = scrollerOf(root) ?? document.documentElement;
  const before = scroller.style.getPropertyValue("scroll-padding-bottom");
  const observer = new ResizeObserver(() => {
    scroller.style.setProperty("scroll-padding-bottom", `${el.offsetHeight}px`);
    el.style.setProperty("--k-bottom-room", String(el.offsetHeight));
    root.style.setProperty("--k-floating-inset", `${el.offsetHeight + (button?.offsetHeight ?? 0)}px`);
  });
  observer.observe(el);
  if (button) observer.observe(button);
  return () => {
    observer.disconnect();
    root.style.removeProperty("--k-floating-inset");
    scroller.style.setProperty("scroll-padding-bottom", before);
  };
};

const JUSTIFY = { start: "flex-start", center: "center", end: "flex-end" } as const;

/**
 * The frame of a page: bars that stay in view, a menu at the side, and the content in a <main>. The page itself
 * scrolls, not a box in it, so the back button, pull to refresh, and the address bar of phones work as usual.
 */
export const Scaffold = (props: ScaffoldProps, content: Content): void => {
  const p = { ...props, ...lookFor("scaffold", props) };
  const { topBarHeight = 64, bottomBarHeight = 64, sidePlacement = "fullHeight", contentId = "main" } = p;
  const { navigationRail, drawer, bottomBar, floatingActionButton: fab } = p;
  const below = sidePlacement === "belowTopBar";
  useScaffoldCss();

  const column = Modifier.css({ display: "flex", "flex-direction": "column", flex: "1 1 0", "min-width": "0" });
  const side = () => {
    navigationRail?.();
    drawer?.();
  };
  const main = () => Element(p.contentAs ?? "main", {
    modifier: Modifier.css({ flex: below ? "1 1 0" : "1 0 auto", "min-width": "0" })
      .padding({ left: "env(safe-area-inset-left)", right: "env(safe-area-inset-right)" })
      .attrs({ id: contentId, tabindex: -1, "data-k-content": "" }).css({ outline: "none" }).overrideWith(lookModifier({ contentPadding: p.contentPadding })).overrideWith(p.parts?.content).overrideWith(p.contentModifier),
  }, content);
  const bottom = () => {
    if (!bottomBar && !fab) return;
    Element("div", {
      modifier: Modifier.position("sticky", { bottom: 0 }).zIndex(40).css({ "flex-shrink": "0" })
        .attr("data-k-bottom", "").attach({ name: "reportHeight", key: Boolean(fab), value: null, setup: reportHeight }),
    }, () => {
      if (fab) {
        // Hangs above the bar, whatever its height, and also while it is hidden.
        Element("div", {
          modifier: Modifier.position("absolute", { left: 0, right: 0, bottom: "100%" }).padding({ horizontal: 16, bottom: "max(16px, env(safe-area-inset-bottom))" })
            .css({ display: "flex", "justify-content": JUSTIFY[p.floatingActionButtonPosition ?? "end"], "pointer-events": "none" }).attr("data-k-fab", ""),
        }, fab);
      }
      bottomBar?.();
    });
  };

  Element("div", {
    modifier: Modifier.fillMaxScreen().then(barColors(p, Colors.background))
      .css({
        display: "flex", "flex-direction": below ? "column" : "row",
        "--k-top-bar-height": px(topBarHeight), "--k-bottom-bar-height": px(bottomBarHeight),
        "--k-side-top": below && p.topBar ? "calc(var(--k-top-bar-height) + env(safe-area-inset-top))" : "0px",
      })
      .attr("data-k-scaffold", "").overrideWith(lookModifier({ textStyle: p.textStyle })).overrideWith(p.modifier),
  }, () => {
    if (p.skipLinkLabel) SkipLink(p.skipLinkLabel, contentId, p.parts?.skipLink);
    if (below) {
      p.topBar?.();
      Element("div", { modifier: Modifier.css({ display: "flex", flex: "1 0 auto", "align-items": "stretch" }) }, () => {
        side();
        main();
      });
      bottom();
    } else {
      side();
      Element("div", { modifier: column }, () => {
        p.topBar?.();
        main();
        bottom();
      });
    }
    p.snackbarHost?.();
  });
};

const SkipLink = (label: string, target: string, look?: ModifierChain): void => {
  Element("a", {
    modifier: raised().position("fixed", { top: 0 }).css({ "inset-inline-start": "12px", translate: "0 -120%", "font-weight": "600", "text-decoration": "none" }).zIndex(70)
      .border(1, Colors.outline).padding({ horizontal: Spacing.large, vertical: 10 }).focus((m) => m.css({ translate: "0 12px" })).overrideWith(look),
    attrs: { href: `#${target}` },
    text: label,
  });
};
