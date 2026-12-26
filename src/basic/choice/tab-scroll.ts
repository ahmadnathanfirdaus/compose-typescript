import { prefersReducedMotion } from "../../animation/reduced-motion.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";

/** Where there is more of something that scrolls. "start" and "end" follow the reading direction, or go from top to bottom. */
export interface ScrollEnds {
  start: boolean;
  end: boolean;
}
export interface ScrollEndsOptions {
  orientation?: "horizontal" | "vertical";
  /** Changes when there are more or fewer things in it. */
  key?: unknown;
}

const isVertical = (o?: ScrollEndsOptions): boolean => o?.orientation === "vertical";
/** Half a pixel of rounding is no reason to say that there is more. */
const ROUNDING = 1;

/**
 * Says whether something that scrolls has more to show at its start and at its end, at first and whenever that changes. For arrows
 * next to a row of tabs, or an edge that fades out.
 */
export const onScrollEnds = (action: (ends: ScrollEnds, element: HTMLElement) => void, options: ScrollEndsOptions = {}): ModifierChain =>
  Modifier.attach({
    name: "onScrollEnds+", key: `${options.orientation} ${String(options.key)}`, value: action,
    setup: (el, read) => {
      let last: ScrollEnds | undefined;
      const update = () => {
        const [size, room, at] = isVertical(options) ? [el.scrollHeight, el.clientHeight, el.scrollTop] : [el.scrollWidth, el.clientWidth, Math.abs(el.scrollLeft)];
        const ends = { start: at > ROUNDING, end: at < size - room - ROUNDING };
        if (last?.start === ends.start && last.end === ends.end) return;
        last = ends;
        read()(ends, el);
      };
      update();
      el.addEventListener("scroll", update, { passive: true });
      const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(update);
      for (const box of [el, ...el.children]) observer?.observe(box);
      return () => {
        el.removeEventListener("scroll", update);
        observer?.disconnect();
      };
    },
  });

export interface ScrollToTabOptions {
  /** false goes there at once, for the first time. */
  animated?: boolean;
  /** "nearest" only scrolls as far as it has to, and not at all for a tab that is in view. Default: "center" */
  align?: "center" | "nearest";
  orientation?: "horizontal" | "vertical";
}
const SELECTED = "[aria-selected=true],[data-k-current]";

/**
 * Brings the open tab into view: the one with aria-selected, or for links the one with `data-k-current`. It scrolls only this
 * element, while scrollIntoView() would also move the page to the tabs.
 */
export const scrollToOpenTab = (row: HTMLElement | null, { animated = true, align = "center", orientation }: ScrollToTabOptions = {}): void => {
  const tab = row?.querySelector(SELECTED);
  const vertical = orientation === "vertical";
  if (!row || !tab || (vertical ? row.scrollHeight <= row.clientHeight : row.scrollWidth <= row.clientWidth)) return;
  const [outer, inner] = [row.getBoundingClientRect(), tab.getBoundingClientRect()];
  const ends = (box: DOMRect) => (vertical ? [box.top, box.top + box.height] : [box.left, box.left + box.width]);
  const [[from, to], [tabFrom, tabTo]] = [ends(outer), ends(inner)];
  const by = align === "center" ? (tabFrom + tabTo) / 2 - (from + to) / 2 : tabFrom < from ? tabFrom - from : Math.max(0, Math.min(tabTo - to, tabFrom - from));
  if (by) row.scrollBy({ [vertical ? "top" : "left"]: by, behavior: animated && !prefersReducedMotion() ? "smooth" : "instant" });
};

/** Scrolls on by as many tabs as fit, for an arrow next to them. */
export const scrollTabs = (row: HTMLElement | null, to: "start" | "end", { orientation }: Pick<ScrollToTabOptions, "orientation"> = {}): void => {
  if (!row) return;
  const vertical = orientation === "vertical";
  const room = vertical ? row.clientHeight : row.clientWidth;
  let by = 0;
  for (const tab of row.querySelectorAll<HTMLElement>("[role=tab],a[href]")) {
    const size = vertical ? tab.offsetHeight : tab.offsetWidth;
    if (by + size > room) break;
    by += size;
  }
  const isTurned = !vertical && getComputedStyle(row).direction === "rtl";
  const sign = (to === "end") !== isTurned ? 1 : -1;
  row.scrollBy({ [vertical ? "top" : "left"]: sign * (by || room), behavior: prefersReducedMotion() ? "instant" : "smooth" });
};
