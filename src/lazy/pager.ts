import { key } from "../runtime/composer.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { rememberSaveableStateHolder } from "../saveable/state-holder.ts";
import { widgetCss } from "../style/css-registry.ts";
import { Modifier, px, type Size } from "../style/modifier.ts";
import { Element, type WithModifier } from "../foundation/element.ts";
import { Announcement } from "../foundation/announcement.ts";
import type { PagerState } from "./pager-state.ts";
import type { LazyItemKey } from "./types.ts";

export interface PagerProps extends WithModifier {
  state: PagerState;
  /** Name of the whole thing for screen readers. */
  label: string;
  /** Name of one page, e.g. "Photo 2 of 5". Also read aloud when another page comes to rest. */
  pageLabel?: (page: number) => string;
  /** Pages to keep ready on both sides. Defaults to 1, so a page is there before it comes into view. */
  beyondViewportPageCount?: number;
  pageSpacing?: Size;
  /** Room on both sides in which the neighbours show. */
  contentPadding?: Size;
  /** false only changes pages from code. */
  userScrollEnabled?: boolean;
  /** Keeps the state of a page when pages are added or removed. Its number by default. */
  pageKey?: (page: number) => LazyItemKey;
}

const usePagerCss = widgetCss("pager", ["[data-k-pager]::-webkit-scrollbar{display:none}"]);

const PagerFrame = (p: PagerProps, isVertical: boolean, content: (page: number) => void): void => {
  usePagerCss();
  const { state, label, beyondViewportPageCount: beyond = 1, contentPadding, userScrollEnabled = true, pageKey = (page: number) => page } = p;
  const holder = rememberSaveableStateHolder();
  const { currentPage, pageCount, isAttached } = state;
  const side = isVertical ? "block" : "inline";
  const lines = isVertical ? "rows" : "columns";
  const spacing = p.pageSpacing === undefined ? undefined : px(p.pageSpacing);
  const keys: Record<string, number> = {
    ...(isVertical ? { ArrowDown: 1, ArrowUp: -1 } : {}), PageDown: 1, PageUp: -1, Home: -Infinity, End: Infinity,
  };

  Element("div", {
    modifier: Modifier.fillMaxWidth().then(isVertical ? Modifier.fillMaxHeight() : undefined).css({
      display: "grid", "grid-auto-flow": isVertical ? "row" : "column", [`grid-auto-${lines}`]: "100%",
      // Only pages that exist get room, until this script can fill the others.
      ...(isAttached && pageCount > 0 && { [`grid-template-${lines}`]: `repeat(${pageCount}, 100%)` }),
      [isVertical ? "overflow-y" : "overflow-x"]: userScrollEnabled ? "auto" : "hidden", [isVertical ? "overflow-x" : "overflow-y"]: "hidden",
      "scroll-snap-type": `${isVertical ? "y" : "x"} mandatory`, "scrollbar-width": "none", "overscroll-behavior": "contain",
      ...(spacing && { gap: spacing }),
      ...(contentPadding !== undefined && { [`padding-${side}`]: px(contentPadding), [`scroll-padding-${side}`]: px(contentPadding) }),
    }).attach(state.attachment(isVertical)).focus((m) => m.css({ "outline-offset": "-2px" })).then(p.modifier),
    attrs: { "data-k-pager": "", role: "region", "aria-label": label, tabindex: 0 },
    on: {
      keydown: (e) => {
        // Controls on a page need these keys themselves.
        if (e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey) return;
        const forward = !isVertical && getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
        const step = keys[e.key] ?? (isVertical ? undefined : { ArrowRight: forward, ArrowLeft: -forward }[e.key]);
        if (step === undefined) return;
        e.preventDefault();
        void state.animateScrollToPage(state.targetPage + step);
      },
    },
  }, () => {
    const from = Math.max(0, Math.min(currentPage, state.targetPage) - beyond);
    const to = Math.min(pageCount - 1, Math.max(currentPage, state.targetPage) + beyond);
    for (let i = from; i <= to; i++) {
      const page = i;
      key(pageKey(page), () => Element("div", {
        modifier: Modifier.css({
          "min-width": "0", "min-height": "0", position: "relative", "scroll-snap-align": "start", "scroll-snap-stop": "always",
          ...(isAttached && { [isVertical ? "grid-row" : "grid-column"]: String(page + 1) }),
        }),
        attrs: {
          "data-k-page": page, role: "group", "aria-label": p.pageLabel?.(page),
          // The Tab key must not wander off to pages nobody sees.
          inert: isAttached && (contentPadding === undefined ? page !== currentPage : Math.abs(page - currentPage) > 1),
        },
      }, () => holder.SaveableStateProvider(pageKey(page), () => PageContent(content, page))));
    }
  });
  DisposableEffect(state, pageCount, () => state.align());
  if (p.pageLabel) SettledPage(state, p.pageLabel);
};

/** On its own, so a page only runs again when it changed itself. */
const PageContent = (content: (page: number) => void, page: number): void => content(page);

const SettledPage = (state: PagerState, pageLabel: (page: number) => string): void => {
  const { settledPage } = state;
  const first = remember(() => ({ page: settledPage, hasLeft: false }));
  Announcement(settledPage === first.page && !first.hasLeft ? "" : pageLabel(settledPage));
  if (settledPage !== first.page) first.hasLeft = true;
};

/**
 * Pages next to each other, one at a time, swiped with a finger or changed with the arrow keys. Only the pages around
 * the current one are on the page. The browser does the swiping, so it feels like everything else on the device.
 *
 *   const pager = rememberPagerState({ pageCount: photos.length });
 *   HorizontalPager({ state: pager, label: "Photos" }, (page) => Photo(photos[page]));
 *   PagerIndicator({ state: pager, label: (page, count) => `Photo ${page + 1} of ${count}` });
 */
export const HorizontalPager = (p: PagerProps, content: (page: number) => void): void => PagerFrame(p, false, content);

/** Pages below each other. Give it a height. */
export const VerticalPager = (p: PagerProps, content: (page: number) => void): void => PagerFrame(p, true, content);
