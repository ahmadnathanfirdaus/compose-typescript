import type { LazyItemKey } from "./types.ts";
import type { LazyModel } from "./lazy-model.ts";

export interface Stretch {
  start: number;
  end: number;
}

/** How far ahead the browser may scroll before the script can add rows. */
const LEAD_MILLIS = 180;

/**
 * Room to fill outside the visible part. While scrolling it lies ahead, and grows with the speed; a list at rest is
 * ready for both directions. `velocity` is in px per ms, positive towards the end.
 */
export const overscanOf = (viewport: number, velocity: number): { before: number; after: number } => {
  const base = Math.max(200, viewport / 2);
  if (Math.abs(velocity) < 0.05) return { before: base, after: base };
  const ahead = Math.min(viewport * 3, base + Math.abs(velocity) * LEAD_MILLIS);
  const behind = Math.max(100, viewport / 5);
  return velocity > 0 ? { before: behind, after: ahead } : { before: ahead, after: behind };
};

/** What to render for this visible part, with at least one unit more on both sides for the Tab key. */
export const windowOf = (model: LazyModel, view: Stretch, overscan: { before: number; after: number }): readonly [number, number] => {
  const [first, last] = model.between(view.start, view.end);
  const [from, to] = model.between(view.start - overscan.before, view.end + overscan.after);
  return [Math.max(0, Math.min(from, first - 1)), Math.min(model.count - 1, Math.max(to, last + 1))];
};

/** Rendering in small steps on every scroll event costs more than a few rows too many. */
export const needsWindow = (model: LazyModel, view: Stretch, overscan: { before: number; after: number }, shown: readonly [number, number]): boolean => {
  const half = { before: overscan.before / 2, after: overscan.after / 2 };
  const [from, to] = windowOf(model, view, half);
  if (from < shown[0] || to > shown[1]) return true;
  const [wantedFrom, wantedTo] = windowOf(model, view, overscan);
  return shown[1] - shown[0] > (wantedTo - wantedFrom + 1) * 2 + 8;
};

export interface Anchor {
  key: LazyItemKey;
  /** Something inside the item, when its start is far above the visible part. */
  element?: Element;
  /** From the start of the visible part to the start of the item, or of that element. */
  distance: number;
}

/**
 * How far the content moved under the reader: positive when it moved towards the end. The first anchor that is still
 * there counts, so removing the row at the top does not make the list jump.
 */
export const shiftOf = (anchors: readonly Anchor[], scrolled: number, distanceNow: (anchor: Anchor) => number | undefined): number => {
  for (const anchor of anchors) {
    const now = distanceNow(anchor);
    if (now !== undefined) return now - (anchor.distance - scrolled);
  }
  return 0;
};
