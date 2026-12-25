import { supportedEasing } from "../css-timing.ts";
import { prefersReducedMotion } from "../reduced-motion.ts";
import type { CssTiming } from "../types.ts";
import { isShifted, NO_SHIFT, remainingShift, type Shift } from "./geometry.ts";

/**
 * Lets one element glide to where it already belongs, after its place on the page has changed. The browser runs it, and
 * nothing around the element moves along.
 */
export class ShiftAnimator {
  private running: { animation: Animation; from: Shift } | null = null;

  constructor(private readonly element: HTMLElement) {}

  /** What is left of the running movement. */
  get current(): Shift {
    if (!this.running) return NO_SHIFT;
    const { animation, from } = this.running;
    return remainingShift(from, animation.effect?.getComputedTiming().progress ?? 1);
  }

  play(from: Shift, { duration, delay, easing }: CssTiming): void {
    this.cancel();
    if (!isShifted(from) || typeof this.element.animate !== "function" || prefersReducedMotion()) return;
    const isScaled = Math.abs(from.scaleX - 1) >= 0.005 || Math.abs(from.scaleY - 1) >= 0.005;
    const frame = (s: Shift): Keyframe => ({
      translate: `${s.x}px ${s.y}px`,
      ...(isScaled && { scale: `${s.scaleX} ${s.scaleY}`, transformOrigin: "0 0" }),
    });
    // Added to what offset() and scale() already do.
    const animation = this.element.animate([frame(from), frame(NO_SHIFT)], { duration, delay, easing: supportedEasing(easing), fill: "backwards", composite: "add" });
    animation.finished?.catch(() => {});
    const running = (this.running = { animation, from });
    animation.onfinish = () => {
      if (this.running === running) this.running = null;
    };
  }

  cancel(): void {
    this.running?.animation.cancel();
    this.running = null;
  }
}
