import { currentGroup, slotGroup } from "../runtime/composer.ts";
import { sameKeys } from "../runtime/remember.ts";
import { withObserver } from "../runtime/state.ts";
import { compositionPath } from "./composition-path.ts";
import { LocalRetainedValuesStore, type RetainedValue, type RetainedValuesStore } from "./retained-values.ts";

export interface RetainOptions<T> {
  /** Called exactly once, when the value is really let go. */
  onRelease?: (value: T) => void;
}

interface Retain {
  <T>(calculation: () => T, options?: RetainOptions<T>): T;
  <T>(key1: unknown, calculation: () => T, options?: RetainOptions<T>): T;
  <T>(key1: unknown, key2: unknown, calculation: () => T, options?: RetainOptions<T>): T;
  <T>(key1: unknown, key2: unknown, key3: unknown, calculation: () => T, options?: RetainOptions<T>): T;
}

interface Slot {
  path: string;
  store: RetainedValuesStore | null;
  held: RetainedValue;
}

/**
 * Like remember, but the same object is still there when the user returns to this page with back or forward.
 * Anything can be retained, also what cannot become JSON: a player, a socket, a loaded list.
 *
 * Lifetime: one entry of the browser history, in memory only. The value is released, and `onRelease` called, when
 *  - a key changes, or the composable leaves while its page stays;
 *  - the entry can no longer be reached: another page was opened after going back, or its address was replaced;
 *  - the user returned to the page and left again without the composable having asked for the value;
 *  - the user has since left more than 20 other pages.
 * A reload or closing the tab drops everything without calling `onRelease`.
 *
 *   const player = retain(videoId, () => new Player(videoId), { onRelease: (p) => p.destroy() });
 */
export const retain: Retain = <T>(...args: unknown[]): T => {
  const last = args[args.length - 1];
  const options = (typeof last === "function" ? {} : last) as RetainOptions<T>;
  const calculationAt = args.length - (typeof last === "function" ? 1 : 2);
  const calculation = args[calculationAt] as () => T;
  const keys = args.slice(0, calculationAt);

  const create = (): RetainedValue => {
    const value = withObserver(null, calculation);
    return { keys, value, release: () => withObserver(null, () => options.onRelease?.(value)) };
  };

  const caller = currentGroup("retain()");
  const g = slotGroup("retain");
  let slot = g.slot as Slot | undefined;
  if (!slot) {
    const path = compositionPath(caller);
    const store = LocalRetainedValuesStore.current;
    slot = g.slot = { path, store, held: store?.claim(path) ?? create() } satisfies Slot;
    g.onDispose = () => {
      const { held } = g.slot as Slot;
      if (store) store.leave(path, held);
      else held.release();
    };
  }
  if (!sameKeys(slot.held.keys, keys)) {
    slot.held.release();
    slot.held = create();
  }
  return slot.held.value as T;
};
