import { onEachFrame } from "../../../animation/frame-clock.ts";
import type { PointerOffset } from "../../../style/modifier/pointer-input.ts";
import { edgeSpeed } from "./scroll-speed.ts";

const SCROLLS = /^(auto|scroll)$/;

/** Every box around the element that can scroll, the inner one first and the page last. */
export const scrollersAround = (element: Element | null): Element[] => {
  const found: Element[] = [];
  const root = document.scrollingElement;
  for (let e = element; e && e !== root && e !== document.body; e = e.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(e);
    if ((SCROLLS.test(overflowY) && e.scrollHeight > e.clientHeight) || (SCROLLS.test(overflowX) && e.scrollWidth > e.clientWidth)) found.push(e);
  }
  return root ? [...found, root] : found;
};

/** Scrolls what is below the pointer while it is held near an edge. */
export class AutoScroll {
  private at: PointerOffset = { x: 0, y: 0 };
  private below: Element | null = null;
  private last = 0;
  private stopFrames: (() => void) | null = null;

  /** `onScrolled` runs after every step, because something else is below the pointer then. */
  constructor(private readonly onScrolled: () => void) {}

  update(at: PointerOffset, below: Element | null): void {
    this.at = at;
    this.below = below;
    if (this.stopFrames) return;
    this.last = 0;
    this.stopFrames = onEachFrame((time) => this.step(time));
  }

  stop(): void {
    this.stopFrames?.();
    this.stopFrames = null;
  }

  private step(time: number): void {
    const seconds = this.last ? Math.min(50, time - this.last) / 1000 : 0;
    this.last = time;
    if (!seconds) return;
    for (const scroller of scrollersAround(this.below)) {
      const isPage = scroller === document.scrollingElement;
      const box = isPage ? { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight } : scroller.getBoundingClientRect();
      const left = edgeSpeed(this.at.x, box.left, box.right) * seconds;
      const top = edgeSpeed(this.at.y, box.top, box.bottom) * seconds;
      if (!left && !top) continue;
      const before = [scroller.scrollLeft, scroller.scrollTop];
      scroller.scrollBy({ left, top, behavior: "instant" });
      // One that is at its end leaves the rest to the box around it.
      if (scroller.scrollLeft === before[0] && scroller.scrollTop === before[1]) continue;
      this.onScrolled();
      return;
    }
  }
}
