import type { Bounds } from "../../../animation/shared/geometry.ts";

export type ArrowDirection = "left" | "right" | "up" | "down";
export const ARROWS: Record<string, ArrowDirection> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };

const centerOf = (b: Bounds) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

/** The nearest box in a direction, or -1. One that is straight ahead goes before one that is closer but to the side. */
export const nearestInDirection = (from: Bounds, boxes: readonly Bounds[], direction: ArrowDirection): number => {
  const start = centerOf(from);
  let best = -1;
  let lowest = Infinity;
  boxes.forEach((box, i) => {
    const { x, y } = centerOf(box);
    const [dx, dy] = [x - start.x, y - start.y];
    const ahead = { left: -dx, right: dx, up: -dy, down: dy }[direction];
    if (ahead < 1) return;
    const cost = ahead + 2 * Math.abs(direction === "left" || direction === "right" ? dy : dx);
    if (cost < lowest) [best, lowest] = [i, cost];
  });
  return best;
};
