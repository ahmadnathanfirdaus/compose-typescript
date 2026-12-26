import { Modifier, type ModifierChain } from "../../framework.ts";
import { canMove } from "../../building-blocks/index.ts";
import { themeMotion } from "../transitions/theme-motion.ts";

const ROW = "data-m-tabs";
/** For the element around the tabs that belong together. */
export const holdsIndicator = Modifier.attr(ROW, "");

interface Place {
  left: number;
  top: number;
  width: number;
  height: number;
}
/** Where it is in the row, however far that has scrolled. */
const placeIn = (row: Element, el: Element): Place => {
  const [outer, inner] = [row.getBoundingClientRect(), el.getBoundingClientRect()];
  return { left: inner.left - outer.left, top: inner.top - outer.top, width: inner.width, height: inner.height };
};

interface Last {
  /** The tab that had the line before. */
  tab: Element;
  /** The line of that tab, and where it was when it went, if it was still on the page. */
  line: Element;
  left?: Place;
}
const lasts = new WeakMap<Element, Last>();
const spec = themeMotion("standard");

const start = (line: HTMLElement): (() => void) | void => {
  const row = line.closest(`[${ROW}]`);
  const tab = line.parentElement;
  if (!row || !tab) return;
  const last = lasts.get(row);
  if (last && last.tab !== tab && row.contains(last.tab) && typeof line.animate === "function" && canMove(spec)) {
    // Where it is right now, also in the middle of a movement, or else below the tab before.
    const before = last.line.isConnected ? placeIn(row, last.line) : last.left ?? placeIn(row, last.tab);
    const now = placeIn(row, line);
    const isVertical = now.height > now.width;
    const { duration, easing } = spec(line).timing!;
    const from = isVertical ? { translate: `0 ${before.top - now.top}px`, height: `${before.height}px` } : { translate: `${before.left - now.left}px 0`, width: `${before.width}px` };
    const to = isVertical ? { translate: "0 0", height: `${now.height}px` } : { translate: "0 0", width: `${now.width}px` };
    if (duration) line.animate([from, to], { duration, easing });
  }
  const own: Last = { tab, line };
  lasts.set(row, own);
  return () => { if (line.isConnected) own.left = placeIn(row, line); };
};

/**
 * The line below the open tab belongs to that tab, so it is right in the exported HTML and with every size of the page. When another tab
 * opens, the line of that one comes from where the line was before.
 */
export const movesFromLastTab = (): ModifierChain => Modifier.attach({ name: "movingIndicator", value: null, setup: start });
