export type SwipeDirection = "startToEnd" | "endToStart";

export interface SwipeRelease {
  /** px from its place; positive toward the end of the line. */
  offset: number;
  /** px per second in the same direction. */
  velocity: number;
  width: number;
  /** Part of the width after which letting go is enough. */
  positionalThreshold: number;
  /** A throw faster than this is enough by itself, in px per second. */
  velocityThreshold: number;
  allowed: Record<SwipeDirection, boolean>;
}

export const directionOf = (offset: number): SwipeDirection | null => (offset > 0 ? "startToEnd" : offset < 0 ? "endToStart" : null);

/** What letting go means: the direction it is dismissed in, or null to go back. */
export const releaseSwipe = ({ offset, velocity, width, positionalThreshold, velocityThreshold, allowed }: SwipeRelease): SwipeDirection | null => {
  const direction = directionOf(offset);
  if (!direction || !allowed[direction] || !width) return null;
  const forward = Math.sign(offset) * velocity;
  // Someone who throws it back has changed their mind, however far it was.
  if (forward <= -velocityThreshold) return null;
  return forward >= velocityThreshold || Math.abs(offset) >= width * positionalThreshold ? direction : null;
};

/** Where it is after moving by `delta`: a direction without an action does not give way. */
export const limitSwipe = (offset: number, delta: number, width: number, allowed: Record<SwipeDirection, boolean>): number =>
  Math.min(allowed.startToEnd ? width : 0, Math.max(allowed.endToStart ? -width : 0, offset + delta));
