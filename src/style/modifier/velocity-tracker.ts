import type { PointerOffset } from "./pointer-input.ts";

/** Speed in px per second, from the movement of the last 100 ms. */
export class VelocityTracker {
  private samples: { t: number; x: number; y: number }[] = [];

  add(t: number, { x, y }: PointerOffset): void {
    this.samples.push({ t, x, y });
    while (this.samples[0].t < t - 100) this.samples.shift();
  }

  /** `now` matters: someone who stops moving and then lets go does not throw. */
  velocity(now: number): PointerOffset {
    const recent = this.samples.filter((s) => s.t >= now - 100);
    const [first, last] = [recent[0], recent.at(-1)];
    if (!first || !last || last.t === first.t) return { x: 0, y: 0 };
    const seconds = (last.t - first.t) / 1000;
    return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
  }
}
