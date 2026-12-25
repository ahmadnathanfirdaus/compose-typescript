/** Where frames come from. Replace it in tests to control time. */
export interface FrameClock {
  /** Calls back once with the time in ms. The result cancels the request. */
  requestFrame(callback: (time: number) => void): () => void;
}

/** Hidden tabs and hidden frames get no animation frames. After this wait a timer steps in, so animations still end. */
const FRAME_LIMIT_MS = 250;

const browserClock: FrameClock = {
  requestFrame: (callback) => {
    const cancel = () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
    const frame = requestAnimationFrame((time) => { cancel(); callback(time); });
    const timer = setTimeout(() => { cancel(); callback(performance.now()); }, FRAME_LIMIT_MS);
    return cancel;
  },
};

let clock = browserClock;
let cancelRequest: (() => void) | null = null;
let lastTime = -Infinity;
const listeners = new Set<(time: number) => void>();

const request = (): void => {
  if (!cancelRequest && listeners.size) cancelRequest = clock.requestFrame(runFrame);
};

const runFrame = (time: number): void => {
  cancelRequest = null;
  // The timer can run slightly ahead of the next animation frame. Time must not go backwards.
  lastTime = Math.max(lastTime, time);
  try {
    for (const listener of [...listeners]) if (listeners.has(listener)) listener(lastTime);
  } finally {
    request();
  }
};

/** Calls `listener` every frame until the result is called. All animations share one request, and none means no work. */
export const onEachFrame = (listener: (time: number) => void): (() => void) => {
  listeners.add(listener);
  request();
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    cancelRequest?.();
    cancelRequest = null;
  };
};

/** Use another clock, or null for the browser's own. Set it before starting animations. */
export const setFrameClock = (next: FrameClock | null): void => {
  cancelRequest?.();
  cancelRequest = null;
  lastTime = -Infinity;
  clock = next ?? browserClock;
  request();
};

export interface ManualFrameClock extends FrameClock {
  /** Runs frames until `millis` have passed. */
  advanceBy(millis: number): void;
  /** Whether something is waiting for the next frame. */
  readonly isActive: boolean;
}
/** A clock for tests: setFrameClock(createManualFrameClock()), then advanceBy(300). */
export const createManualFrameClock = (frameMillis = 16): ManualFrameClock => {
  let now = 0;
  let pending: ((time: number) => void) | null = null;
  const frame = () => {
    const callback = pending;
    pending = null;
    callback?.(now);
  };
  return {
    requestFrame: (callback) => {
      pending = callback;
      return () => {
        if (pending === callback) pending = null;
      };
    },
    advanceBy: (millis) => {
      const end = now + millis;
      // The first frame only marks where an animation starts.
      frame();
      while (now < end) {
        now = Math.min(end, now + frameMillis);
        frame();
      }
    },
    get isActive() { return pending !== null; },
  };
};
