import type { Attachment } from "../../host/types.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { widgetCss } from "../../style/css-registry.ts";

/** Which go first when there is no room: those after the start, so where people are and the step above it stay the longest. */
const order = (count: number, keepAtStart = 1): number[] => {
  const kept = Math.max(0, Math.min(keepAtStart, count - 1));
  return [...Array.from({ length: Math.max(0, count - 1 - kept) }, (_, i) => i + kept), ...Array.from({ length: kept }, (_, i) => kept - 1 - i)];
};

/** How many have to go. `more` is the width of what stands in for them. */
export const crumbsToHide = (widths: readonly number[], more: number, room: number, atLeast = 0, keepAtStart = 1): number => {
  const queue = order(widths.length, keepAtStart);
  let left = widths.reduce((sum, width) => sum + width, 0);
  let hidden = 0;
  while (hidden < queue.length && (hidden < atLeast || left + (hidden ? more : 0) > room + 0.5)) left -= widths[queue[hidden++]];
  return hidden;
};
/** The places of the first `hidden` ones to go, from left to right. */
export const hiddenPlaces = (count: number, hidden: number, keepAtStart = 1): number[] => order(count, keepAtStart).slice(0, hidden).sort((a, b) => a - b);

/**
 * All of them stay on the page: search engines follow every link, and their widths can be read at any time. Until the script is
 * there, long names end in "..." on the same line, so nothing below moves.
 */
export const useCrumbsCss = widgetCss("breadcrumbs", [
  "[data-k-crumbs]{display:flex;align-items:center;list-style:none;margin:0;padding:0;min-width:0;position:relative}",
  "[data-k-crumbs]>li{display:flex;align-items:center;flex:0 3 auto;min-width:0}[data-k-crumbs]>li>:first-child{min-width:0}",
  "[data-k-crumbs]>li:last-child{flex-shrink:1}[data-k-crumbs]>[data-k-more-crumbs]{flex:none}",
  "[data-k-crumbs]>[data-k-away]{position:absolute;visibility:hidden;pointer-events:none}",
  "[data-k-crumbs=wrap]{flex-wrap:wrap}",
  "[data-k-crumbs][data-k-measure]>li{position:static;flex:none}",
]);

/** How many crumbs are left out, and what finds that out. `atLeast` is how many always are. */
export const rememberHiddenCrumbs = (names: string, atLeast: number, keepAtStart = 1, wraps = false): { hidden: number; attachment: Attachment } => {
  const state = remember(names, atLeast, wraps, () => mutableStateOf(atLeast));
  const attachment = remember(state, (): Attachment => ({
    name: "fittingCrumbs", key: state, value: null,
    setup: (list) => {
      if (wraps) return;
      const measure = () => {
        list.setAttribute("data-k-measure", "");
        const widths: number[] = [];
        let more = 0;
        for (const item of list.children) {
          const { width } = item.getBoundingClientRect();
          if (item.hasAttribute("data-k-more-crumbs")) more = width;
          else widths.push(width);
        }
        list.removeAttribute("data-k-measure");
        state.value = crumbsToHide(widths, more, list.clientWidth, atLeast, keepAtStart);
      };
      measure();
      // The fonts of the page may still be on their way.
      let isGone = false;
      void document.fonts?.ready.then(() => { if (!isGone) measure(); });
      const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
      observer?.observe(list);
      return () => {
        isGone = true;
        observer?.disconnect();
      };
    },
  }));
  return { hidden: state.value, attachment };
};
