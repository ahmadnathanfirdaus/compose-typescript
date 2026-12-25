import type { ElementRef } from "../host/types.ts";
import { slotGroup } from "./composer.ts";
import { mutableStateOf, withObserver, type State } from "./state.ts";

export const sameKeys = (a: unknown[], b: unknown[]): boolean =>
  a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

interface Remember {
  <T>(calculation: () => T): T;
  <T>(key1: unknown, calculation: () => T): T;
  <T>(key1: unknown, key2: unknown, calculation: () => T): T;
  <T>(key1: unknown, key2: unknown, key3: unknown, calculation: () => T): T;
  <T>(...keysAndCalculation: [...keys: unknown[], calculation: () => T]): T;
}

/**
 * remember(() => mutableStateOf(0))
 * remember(userId, () => mutableStateOf(...))  // recalculated when userId changes; any number of keys
 */
export const remember: Remember = <T>(...args: unknown[]): T => {
  const calculation = args[args.length - 1] as () => T;
  const keys = args.slice(0, -1);
  const g = slotGroup("remember");
  if (!g.slot || !sameKeys(g.slot.keys, keys)) {
    g.slot = { keys, value: withObserver(null, calculation) };
  }
  return g.slot.value;
};

/** The latest value, for reading inside long-lived effects or callbacks. */
export const rememberUpdatedState = <T>(value: T): State<T> => {
  const g = slotGroup("updated");
  g.slot ??= mutableStateOf(value);
  g.slot.value = value;
  return g.slot;
};

/** Unique id for linking elements (aria-controls, for). Identical in exported HTML and the browser. */
export const rememberId = (prefix = "k"): string => {
  const g = slotGroup("id");
  return (g.slot ??= `${prefix}-${g.root.nextId++}`);
};

export const rememberElementRef = <E extends Element = HTMLElement>(): ElementRef<E> => {
  const g = slotGroup("ref");
  return (g.slot ??= { current: null });
};
