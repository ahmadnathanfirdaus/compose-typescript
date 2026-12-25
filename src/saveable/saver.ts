import { isMutableState, mutableStateOf, type MutableState } from "../runtime/state.ts";
import { isStateList, toMutableStateList } from "../runtime/state-list.ts";
import { SnapshotStateMap, toMutableStateMap } from "../runtime/state-map.ts";
import { SnapshotStateSet, toMutableStateSet } from "../runtime/state-set.ts";

/** Turns a value into JSON and back. Returning undefined means: do not save, or start from the initial value. */
export interface Saver<Original, Saved = unknown> {
  save(value: Original): Saved | undefined;
  restore(saved: Saved): Original | undefined;
}

/** For classes that are easily described by a few values in order. */
export const listSaver = <Original, Item>(config: {
  save: (value: Original) => readonly Item[] | undefined;
  restore: (items: Item[]) => Original | undefined;
}): Saver<Original, readonly Item[]> => ({
  save: config.save,
  restore: (saved) => config.restore([...saved]),
});

/** For classes that are easily described by named values. */
export const mapSaver = <Original, Fields extends object>(config: {
  save: (value: Original) => Fields | undefined;
  restore: (fields: Fields) => Original | undefined;
}): Saver<Original, Fields> => ({ save: config.save, restore: config.restore });

/** Named rather than positional, so an error about one part reads like "state.value.date". Empty means undefined. */
interface Tagged {
  value?: unknown;
  state?: Tagged;
  list?: unknown[];
  map?: [unknown, unknown][];
  set?: unknown[];
}

const saveAny = (value: unknown): Tagged => {
  if (value === undefined) return {};
  if (isMutableState(value)) return { state: saveAny(value.value) };
  if (isStateList(value)) return { list: [...value] };
  if (value instanceof SnapshotStateMap) return { map: [...value] };
  if (value instanceof SnapshotStateSet) return { set: [...value] };
  return { value };
};
const restoreAny = (saved: Tagged): unknown => {
  if (saved.state) return mutableStateOf(restoreAny(saved.state));
  if (saved.list) return toMutableStateList(saved.list);
  if (saved.map) return toMutableStateMap(saved.map);
  if (saved.set) return toMutableStateSet(saved.set);
  return saved.value;
};
const automatic: Saver<any, Tagged> = { save: saveAny, restore: restoreAny };

/** The default: JSON values, mutableStateOf with such a value, and state lists, maps, and sets of them. */
export const autoSaver = <T>(): Saver<T> => automatic as unknown as Saver<T>;

/** Saves the content of a MutableState with another saver. */
export const mutableStateSaver = <T>(inner: Saver<T, any>): Saver<MutableState<T>> => ({
  save: (state) => inner.save(state.value),
  restore: (saved) => {
    const value = inner.restore(saved);
    return value === undefined ? undefined : mutableStateOf(value);
  },
});

/** Lets an object take over what was saved without being replaced. */
export const ADOPT = Symbol("adopt");
interface Adopting {
  [ADOPT](restored: unknown): void;
}
const isAdopting = (v: unknown): v is Adopting => typeof v === "object" && v !== null && ADOPT in v;

const kindOf = (value: unknown): string => {
  if (isMutableState(value)) return "state";
  if (isStateList(value)) return "list";
  if (value instanceof SnapshotStateMap) return "map";
  if (value instanceof SnapshotStateSet) return "set";
  return isAdopting(value) ? "adopting" : "value";
};

/**
 * Brings a saved value back into `initial`. State keeps its identity, because lambdas, effects, and derived state
 * may already hold it. Saved data of another kind comes from an older version of the code and is ignored.
 */
export const applyRestored = <T>(initial: T, restored: T | undefined): T => {
  const kind = kindOf(initial);
  if (restored === undefined || kind !== kindOf(restored)) return initial;
  if (kind === "value") return restored;
  if (isMutableState(initial)) {
    const saved = (restored as MutableState<unknown>).value;
    initial.value = kindOf(initial.value) === "value" && kindOf(saved) === "value" ? saved : applyRestored(initial.value, saved);
  } else if (isAdopting(initial)) initial[ADOPT](restored);
  else (initial as { replaceAll(items: unknown): void }).replaceAll(restored);
  return initial;
};
