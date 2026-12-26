import type { DetectedCode } from "../types.ts";

/** A code that stays in view is new once. It is new again after it was out of view for `afterMillis`. */
export class RepeatFilter {
  private readonly lastSeen = new Map<string, number>();

  constructor(private readonly afterMillis: number) {}

  private keyOf({ format, text }: DetectedCode): string { return `${format}:${text}`; }

  /** Tells it what is in view, before asking about any of them. */
  look(codes: readonly DetectedCode[], now: number): void {
    for (const [key, time] of this.lastSeen) if (now - time > this.afterMillis) this.lastSeen.delete(key);
    for (const code of codes) if (!this.isNew(code)) this.lastSeen.set(this.keyOf(code), now);
  }
  isNew(code: DetectedCode): boolean { return !this.lastSeen.has(this.keyOf(code)); }
  remember(code: DetectedCode, now: number): void { this.lastSeen.set(this.keyOf(code), now); }
  forget(): void { this.lastSeen.clear(); }
}
