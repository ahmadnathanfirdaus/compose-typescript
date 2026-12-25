import type { Content } from "../../runtime/composer.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, px, type ModifierChain, type Size } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { contentColorFor } from "../content/content-color.ts";
import { Element, type WithModifier } from "../element.ts";
import { scrollerOf } from "./scroll-behavior.ts";

export interface ScaffoldProps extends WithModifier {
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
  color?: string;
  contentColor?: string;
  /** "main" by default. Use "div" for a scaffold inside a page that already has one. */
  contentAs?: "main" | "div" | "section";
  contentId?: string;
  contentModifier?: ModifierChain;
}

const useScaffoldCss = widgetCss("scaffold", [
  // A heading or field that is scrolled to must not end up under the bars.
  "[data-k-content],[data-k-content] [id],[data-k-content] :focus-visible{scroll-margin-block:calc(var(--k-top-bar-height) + env(safe-area-inset-top) + 8px) 8px}",
  "[data-k-fab]>*{pointer-events:auto}",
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
export const Scaffold = (p: ScaffoldProps, content: Content): void => {
  const { topBarHeight = 64, bottomBarHeight = 64, sidePlacement = "fullHeight", contentId = "main", color = Colors.background } = p;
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
      .attrs({ id: contentId, tabindex: -1, "data-k-content": "" }).css({ outline: "none" }).then(p.contentModifier),
  }, content);
  const bottom = () => {
    if (!bottomBar && !fab) return;
    Element("div", {
      modifier: Modifier.position("sticky", { bottom: 0 }).zIndex(40).css({ "flex-shrink": "0" })
        .attach({ name: "reportHeight", key: Boolean(fab), value: null, setup: reportHeight }),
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
    modifier: Modifier.fillMaxScreen().background(color).color(p.contentColor ?? contentColorFor(color) ?? "inherit")
      .css({
        display: "flex", "flex-direction": below ? "column" : "row",
        "--k-top-bar-height": px(topBarHeight), "--k-bottom-bar-height": px(bottomBarHeight),
        "--k-side-top": below && p.topBar ? "calc(var(--k-top-bar-height) + env(safe-area-inset-top))" : "0px",
      })
      .attr("data-k-scaffold", "").then(p.modifier),
  }, () => {
    if (p.skipLinkLabel) SkipLink(p.skipLinkLabel, contentId);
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

const SkipLink = (label: string, target: string): void => {
  Element("a", {
    modifier: Modifier.position("fixed", { top: 0 }).css({ "inset-inline-start": "12px", translate: "0 -120%" }).zIndex(70)
      .background(Colors.surface).color(Colors.primary).padding(12).borderRadius(Shapes.small)
      .focus((m) => m.css({ translate: "0 12px" })),
    attrs: { href: `#${target}` },
    text: label,
  });
};
