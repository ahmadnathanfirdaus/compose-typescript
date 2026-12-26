import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";

export interface BarScrollOptions {
  /** Leaves while people scroll down, and returns while they scroll up. */
  hide?: boolean;
  /** Counts as scrolled from here, in px. Default: 0 */
  threshold?: number;
  /** The look of the bar follows the scroll position with a scroll timeline in CSS. Then nothing listens where the browser has those, unless the bar hides. */
  hasTimeline?: boolean;
  /** How it moves, as CSS values, such as a value of a theme. Without a duration it is gone at once. */
  duration?: string;
  easing?: string;
}

const useBarScrollCss = widgetCss("bar-scroll", [
  // Something inside with focus has to stay visible.
  "[data-k-bar-side=top][data-k-hidden]:not(:focus-within){translate:0 -100%}[data-k-bar-side=bottom][data-k-hidden]:not(:focus-within){translate:0 100%}",
  "[data-k-bar-side]{--k-bar-time:0s;--k-bar-ease:ease}",
  "@media (prefers-reduced-motion:no-preference){[data-k-bar-side]{transition:translate var(--k-bar-time) var(--k-bar-ease),background-color var(--k-bar-time)}}",
]);

/** The box that scrolls this element, or null for the page. */
export const scrollerOf = (el: HTMLElement): HTMLElement | null => {
  for (let at = el.parentElement; at && at !== document.body && at !== document.documentElement; at = at.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
  }
  return null;
};

/** Direction changes smaller than this are a finger that is not quite still. */
const JITTER = 6;

const follow = (el: HTMLElement, read: () => BarScrollOptions): (() => void) | void => {
  // CSS can follow the scroll position by itself in most browsers. The direction only JavaScript knows.
  const { hide: hides, hasTimeline } = read();
  if (!hides && hasTimeline && typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll()")) return;
  const scroller = scrollerOf(el);
  const target: HTMLElement | Window = scroller ?? window;
  const top = () => Math.max(0, scroller ? scroller.scrollTop : window.scrollY);
  let last = top();
  // Only sets attributes, and only when something changes. CSS does the moving.
  const onScroll = () => {
    const now = top();
    const { hide = false, threshold = 0 } = read();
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

/**
 * How a bar at the top or the bottom reacts while the page scrolls, or the box that it is in: `barScroll("top", { hide: true })`. The
 * element has the attribute `data-k-scrolled` once something is below the bar, for a shadow or another color, and `data-k-hidden`
 * while it is away. Something inside with the focus keeps it in view.
 */
export const barScroll = (side: "top" | "bottom", options: BarScrollOptions = {}): ModifierChain => {
  useBarScrollCss();
  const { duration, easing } = options;
  return Modifier.attr("data-k-bar-side", side).css({ ...(duration && { "--k-bar-time": duration }), ...(easing && { "--k-bar-ease": easing }) })
    .attach<BarScrollOptions>({ name: "barScroll", key: options.hide, value: options, setup: follow });
};
