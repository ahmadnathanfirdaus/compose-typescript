import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf, type State } from "../../runtime/state.ts";

export interface DelayedVisibleOptions {
  /** Work that is done sooner never shows an indicator. Defaults to 300 ms. */
  delayMillis?: number;
  /** An indicator that did appear stays this long, so it does not flash. Defaults to 500 ms. */
  minVisibleMillis?: number;
}

/**
 * Follows `active`, but late: true only once it has been active for a while, and then for long enough to be seen.
 * Always false in exported HTML.
 */
export const rememberDelayedVisible = (active: boolean, { delayMillis = 300, minVisibleMillis = 500 }: DelayedVisibleOptions = {}): State<boolean> => {
  const visible = remember(() => mutableStateOf(false));
  const shown = remember(() => ({ at: 0 }));
  DisposableEffect(active, delayMillis, minVisibleMillis, () => {
    if (visible.value === active) return;
    const change = () => {
      shown.at = Date.now();
      visible.value = active;
    };
    const wait = active ? delayMillis : shown.at + minVisibleMillis - Date.now();
    if (wait <= 0) return change();
    const timer = setTimeout(change, wait);
    return () => clearTimeout(timer);
  });
  return visible;
};
