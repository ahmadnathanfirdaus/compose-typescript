import { Source } from "./state.ts";

/** A Set whose reads are tracked and whose changes rerun the readers. */
export class SnapshotStateSet<T> extends Set<T> {
  private readonly source = new Source();

  /** Adds many items as one change. */
  addAll(items: Iterable<T>): void {
    const before = super.size;
    for (const item of [...items]) super.add(item);
    if (super.size !== before) this.source.emitChange();
  }
  /** Swaps the whole content as one change. */
  replaceAll(items: Iterable<T>): void {
    const next = new Set(items);
    const now = [...super.values()];
    if (now.length === next.size && [...next].every((item, i) => Object.is(item, now[i]))) return;
    super.clear();
    for (const item of next) super.add(item);
    this.source.emitChange();
  }
  /** Removes every match as one change and returns how many there were. */
  removeIf(predicate: (item: T) => boolean): number {
    const matches = [...super.values()].filter(predicate);
    for (const item of matches) super.delete(item);
    if (matches.length) this.source.emitChange();
    return matches.length;
  }

  override add(item: T): this {
    if (super.has(item)) return this;
    super.add(item);
    this.source.emitChange();
    return this;
  }
  override delete(item: T): boolean {
    const deleted = super.delete(item);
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
  override has(item: T): boolean {
    this.source.track();
    return super.has(item);
  }
  override forEach(callback: (item: T, again: T, set: Set<T>) => void, thisArg?: unknown): void {
    this.source.track();
    super.forEach(callback, thisArg);
  }
  override keys(): SetIterator<T> {
    this.source.track();
    return super.keys();
  }
  override values(): SetIterator<T> {
    this.source.track();
    return super.values();
  }
  override entries(): SetIterator<[T, T]> {
    this.source.track();
    return super.entries();
  }
  override [Symbol.iterator](): SetIterator<T> {
    return this.values();
  }
}

// union() and friends read the set internally, past the methods above, so without this they would not be tracked.
const COMBINING = ["union", "intersection", "difference", "symmetricDifference", "isSubsetOf", "isSupersetOf", "isDisjointFrom"];
for (const name of COMBINING) {
  const native = (Set.prototype as unknown as Record<string, ((this: Set<unknown>, other: unknown) => unknown) | undefined>)[name];
  if (!native) continue;
  Object.defineProperty(SnapshotStateSet.prototype, name, {
    configurable: true,
    writable: true,
    value(this: SnapshotStateSet<unknown>, other: unknown) {
      void this.size;
      return native.call(this, other);
    },
  });
}

/** Copies the items; later changes to the original are not followed. */
export const toMutableStateSet = <T>(items: Iterable<T>): SnapshotStateSet<T> => {
  const set = new SnapshotStateSet<T>();
  set.addAll(items);
  return set;
};

export const mutableStateSetOf = <T>(...items: T[]): SnapshotStateSet<T> => toMutableStateSet(items);
