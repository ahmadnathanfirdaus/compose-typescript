import { Source } from "./state.ts";

/** A Map whose reads are tracked and whose changes rerun the readers. */
export class SnapshotStateMap<K, V> extends Map<K, V> {
  private readonly source = new Source();

  /** Adds or overwrites many entries as one change. */
  putAll(entries: Iterable<readonly [K, V]>): void {
    let changed = false;
    for (const [key, value] of [...entries]) changed = this.put(key, value) || changed;
    if (changed) this.source.emitChange();
  }
  /** Swaps the whole content as one change. */
  replaceAll(entries: Iterable<readonly [K, V]>): void {
    const next = new Map(entries);
    const now = [...super.entries()];
    if (now.length === next.size && [...next].every(([k, v], i) => Object.is(k, now[i][0]) && Object.is(v, now[i][1]))) return;
    super.clear();
    for (const [key, value] of next) super.set(key, value);
    this.source.emitChange();
  }
  /** Removes every match as one change and returns how many there were. */
  removeIf(predicate: (value: V, key: K) => boolean): number {
    const matches = [...super.entries()].filter(([key, value]) => predicate(value, key));
    for (const [key] of matches) super.delete(key);
    if (matches.length) this.source.emitChange();
    return matches.length;
  }

  override set(key: K, value: V): this {
    if (this.put(key, value)) this.source.emitChange();
    return this;
  }
  override delete(key: K): boolean {
    const deleted = super.delete(key);
    if (deleted) this.source.emitChange();
    return deleted;
  }
  override clear(): void {
    if (!super.size) return;
    super.clear();
    this.source.emitChange();
  }

  override get size(): number {
    this.source.track();
    return super.size;
  }
  override get(key: K): V | undefined {
    this.source.track();
    return super.get(key);
  }
  override has(key: K): boolean {
    this.source.track();
    return super.has(key);
  }
  override forEach(callback: (value: V, key: K, map: Map<K, V>) => void, thisArg?: unknown): void {
    this.source.track();
    super.forEach(callback, thisArg);
  }
  override keys(): MapIterator<K> {
    this.source.track();
    return super.keys();
  }
  override values(): MapIterator<V> {
    this.source.track();
    return super.values();
  }
  override entries(): MapIterator<[K, V]> {
    this.source.track();
    return super.entries();
  }
  override [Symbol.iterator](): MapIterator<[K, V]> {
    return this.entries();
  }

  private put(key: K, value: V): boolean {
    if (super.has(key) && Object.is(super.get(key), value)) return false;
    super.set(key, value);
    return true;
  }
}

/** Copies the entries; later changes to the original are not followed. */
export const toMutableStateMap = <K, V>(entries: Iterable<readonly [K, V]>): SnapshotStateMap<K, V> => {
  const map = new SnapshotStateMap<K, V>();
  map.putAll(entries);
  return map;
};

/** mutableStateMapOf(["a", 1], ["b", 2]) */
export const mutableStateMapOf = <K, V>(...entries: (readonly [K, V])[]): SnapshotStateMap<K, V> => toMutableStateMap(entries);
