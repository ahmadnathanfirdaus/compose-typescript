import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Motion } from "../../style/theme.ts";

interface BarScroll {
  /** Leave while scrolling down, return while scrolling up. */
  hide: boolean;
  /** Counts as scrolled from here, in px. */
  threshold: number;
}

const useBarScrollCss = widgetCss("bar-scroll", [
  // Something inside with focus has to stay visible.
  "[data-k-bar-side=top][data-k-hidden]:not(:focus-within){translate:0 -100%}[data-k-bar-side=bottom][data-k-hidden]:not(:focus-within){translate:0 100%}",
  `@media (prefers-reduced-motion:no-preference){[data-k-bar-side]{transition:translate ${Motion.medium} ${Motion.standard},background-color ${Motion.medium}}}`,
]);

/** Internal: the box that scrolls this element, or null for the page. */
export const scrollerOf = (el: HTMLElement): HTMLElement | null => {
  for (let at = el.parentElement; at && at !== document.body && at !== document.documentElement; at = at.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
  }
  return null;
};

/** Direction changes smaller than this are a finger that is not quite still. */
const JITTER = 6;

const follow = (el: HTMLElement, read: () => BarScroll): (() => void) | void => {
  // CSS can follow the scroll position by itself in most browsers. The direction only JavaScript knows.
  if (!read().hide && typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll()")) return;
  const scroller = scrollerOf(el);
  const target: HTMLElement | Window = scroller ?? window;
  const top = () => Math.max(0, scroller ? scroller.scrollTop : window.scrollY);
  let last = top();
  // Only sets attributes, and only when something changes. CSS does the moving.
  const onScroll = () => {
    const now = top();
    const { hide, threshold } = read();
    el.toggleAttribute("data-k-scrolled", now > threshold);
    if (Math.abs(now - last) < JITTER) return;
    // Before that, hiding would show the empty place of the bar itself.
    el.toggleAttribute("data-k-hidden", hide && now > last && now > el.offsetHeight);
    last = now;
  };
  onScroll();
  target.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    target.removeEventListener("scroll", onScroll);
    el.removeAttribute("data-k-hidden");
    el.removeAttribute("data-k-scrolled");
  };
};

/** Internal: how a bar reacts to scrolling of the page, or of the box it is in. */
export const barScroll = (side: "top" | "bottom", value: BarScroll): ModifierChain => {
  useBarScrollCss();
  return Modifier.attr("data-k-bar-side", side).attach<BarScroll>({ name: "barScroll", key: value.hide, value, setup: follow });
};
