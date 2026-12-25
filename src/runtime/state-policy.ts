/** Decides whether an assignment counts as a change. Readers only run again when `equivalent` is false. */
export interface SnapshotMutationPolicy<T> {
  equivalent(current: T, next: T): boolean;
}

const isPlainObject = (v: object): v is Record<string, unknown> => {
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
};

const structurallyEqual = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  if (typeof (a as { equals?: unknown }).equals === "function") {
    return Boolean((a as { equals(other: unknown): boolean }).equals(b));
  }
  if (Array.isArray(a)) {
    return Array.isArray(b) && a.length === b.length && a.every((v, i) => structurallyEqual(v, b[i]));
  }
  if (a instanceof Date) return b instanceof Date && a.getTime() === b.getTime();
  if (a instanceof Map) {
    return b instanceof Map && a.size === b.size && [...a].every(([k, v]) => b.has(k) && structurallyEqual(v, b.get(k)));
  }
  if (a instanceof Set) return b instanceof Set && a.size === b.size && [...a].every((v) => b.has(v));
  if (!isPlainObject(a) || !isPlainObject(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && structurallyEqual(a[k], b[k]));
};

const structural: SnapshotMutationPolicy<unknown> = { equivalent: structurallyEqual };
const referential: SnapshotMutationPolicy<unknown> = { equivalent: Object.is };
const neverEqual: SnapshotMutationPolicy<unknown> = { equivalent: () => false };

/** Compares contents: objects, arrays, Map, Set, Date, and anything with an `equals` method. */
export const structuralEqualityPolicy = <T>(): SnapshotMutationPolicy<T> => structural;

/** The default: only another value or another object counts as a change. */
export const referentialEqualityPolicy = <T>(): SnapshotMutationPolicy<T> => referential;

/** Every assignment counts as a change, even of the same value. */
export const neverEqualPolicy = <T>(): SnapshotMutationPolicy<T> => neverEqual;
