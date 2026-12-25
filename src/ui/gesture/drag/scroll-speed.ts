/** Close to an edge, in px. */
const ZONE = 56;
/** px per second, right at the edge or beyond it. */
const FASTEST = 1100;

/** How fast to scroll while something is held at `at`, in a box from `start` to `end`. Negative goes back to the start. */
export const edgeSpeed = (at: number, start: number, end: number): number => {
  // In a low box the zones must not meet, or there would be no place to hold still.
  const zone = Math.min(ZONE, (end - start) / 4);
  if (zone <= 0) return 0;
  const depth = at < start + zone ? (at - start - zone) / zone : at > end - zone ? (at - end + zone) / zone : 0;
  const limited = Math.max(-1, Math.min(1, depth));
  return limited * Math.abs(limited) * FASTEST;
};
