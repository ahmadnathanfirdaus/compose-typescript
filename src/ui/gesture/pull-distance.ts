/** How far to go before letting go refreshes, in px. */
export const PULL_THRESHOLD = 72;

/**
 * How far the indicator comes down for a finger that moved this far. Half as fast up to the threshold, and then slower
 * and slower: it never gets further than twice the threshold.
 */
export const pullOffset = (distance: number, threshold: number): number => {
  const offset = Math.max(0, distance) / 2;
  if (offset <= threshold) return offset;
  const over = offset / threshold - 1;
  return threshold * (1 + over / (1 + over));
};

export type PullIntent = "undecided" | "pull" | "scroll";
/** What the first movement of a finger is meant to do, at the top of everything that can scroll. */
export const pullIntent = (dx: number, dy: number): PullIntent => {
  if (Math.hypot(dx, dy) < 4) return "undecided";
  return dy > 0 && dy > Math.abs(dx) * 1.2 ? "pull" : "scroll";
};
