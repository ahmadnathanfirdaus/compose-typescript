import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";

/** Long enough to smooth out bursts, short enough to notice a slower connection. */
const WINDOW_MS = 5000;
/** Speeds measured over less than this jump around too much to show. */
const MIN_SPAN_MS = 800;
/** A number that changes ten times a second cannot be read. */
const UPDATE_MS = 1000;
/** Without any news for this long, the last speed is no longer true. */
const STALLED_MS = 4000;

/** Average speed over the last seconds. */
export class TransferRate {
  private samples: { at: number; bytes: number }[] = [];

  add(bytes: number, at: number): void {
    // Started over, or the server lost something.
    if (bytes < (this.samples.at(-1)?.bytes ?? 0)) this.samples = [];
    this.samples.push({ at, bytes });
    while (this.samples.length > 2 && this.samples[1].at <= at - WINDOW_MS) this.samples.shift();
  }
  reset(): void {
    this.samples = [];
  }
  /** null while there is too little to go by. */
  get bytesPerSecond(): number | null {
    const [first, last] = [this.samples[0], this.samples.at(-1)];
    if (!first || !last || last.at - first.at < MIN_SPAN_MS || last.bytes <= first.bytes) return null;
    return ((last.bytes - first.bytes) * 1000) / (last.at - first.at);
  }
}

/** Speed of something that reports how many bytes were sent. null when it is not moving. */
export const rememberTransferRate = (sentBytes: number, isMoving: boolean): number | null => {
  const shown = remember(() => mutableStateOf<number | null>(null));
  const rate = remember(() => ({ of: new TransferRate(), shownAt: -Infinity }));
  DisposableEffect(sentBytes, isMoving, () => {
    if (!isMoving) {
      rate.of.reset();
      shown.value = null;
      return;
    }
    const now = Date.now();
    rate.of.add(sentBytes, now);
    if (shown.value === null || now - rate.shownAt >= UPDATE_MS) {
      shown.value = rate.of.bytesPerSecond;
      rate.shownAt = now;
    }
    const timer = setTimeout(() => {
      rate.of.reset();
      shown.value = null;
    }, STALLED_MS);
    return () => clearTimeout(timer);
  });
  return shown.value;
};

export const secondsLeft = (remainingBytes: number, bytesPerSecond: number | null): number | null =>
  bytesPerSecond ? Math.ceil(remainingBytes / bytesPerSecond) : null;
