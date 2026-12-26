import type { LazyItemKey } from "../../lazy/types.ts";

export interface Selection {
  readonly keys: ReadonlySet<LazyItemKey>;
  /** Also rows on a server that were never loaded. */
  readonly isAll: boolean;
}
export const NOTHING: Selection = { keys: new Set(), isAll: false };

export const isSelected = (s: Selection, key: LazyItemKey): boolean => s.isAll || s.keys.has(key);

/** `known` are the rows on this page: taking one away from "everything" leaves the others of the page. */
export const select = (s: Selection, keys: readonly LazyItemKey[], on: boolean, known: readonly LazyItemKey[]): Selection => {
  if (s.isAll && on) return s;
  const next = new Set(s.isAll ? known : s.keys);
  for (const key of keys) on ? next.add(key) : next.delete(key);
  return { keys: next, isAll: false };
};

/** Everything between two rows, in the order on the page. Only the last one when the first is not there anymore. */
export const rangeBetween = (keys: readonly LazyItemKey[], from: LazyItemKey | null, to: LazyItemKey): readonly LazyItemKey[] => {
  const [a, b] = [from === null ? -1 : keys.indexOf(from), keys.indexOf(to)];
  return a < 0 || b < 0 ? [to] : keys.slice(Math.min(a, b), Math.max(a, b) + 1);
};
