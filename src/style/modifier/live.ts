import { clearDeps, withObserver, type Observer } from "../../runtime/state.ts";

export interface Live {
  /** Runs again soon, at most once per batch of changes. */
  refresh: () => void;
  stop: () => void;
}

/**
 * Runs `block` now, and again whenever state it reads changes, without recomposition.
 * Reruns wait for a microtask: several changes in one frame become one run, still before the browser paints.
 */
export const runLive = (block: () => void): Live => {
  let [queued, stopped] = [false, false];
  const observer: Observer = { deps: new Set(), notify: () => refresh() };
  const run = () => {
    queued = false;
    if (stopped) return;
    clearDeps(observer);
    withObserver(observer, block);
  };
  const refresh = () => {
    if (queued || stopped) return;
    queued = true;
    queueMicrotask(run);
  };
  run();
  return {
    refresh,
    stop: () => {
      stopped = true;
      clearDeps(observer);
    },
  };
};
