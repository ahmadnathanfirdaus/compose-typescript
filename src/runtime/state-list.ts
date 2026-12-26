import { Source } from "./state.ts";

/**
 * An array whose reads are tracked and whose changes rerun the readers. It behaves like any other array,
 * except that structuredClone() and postMessage() need a copy: `[...list]`. For long lists prefer `for...of` or
 * methods over `list[i]` in a loop, which is tracked once per item.
 */
export interface SnapshotStateList<T> extends Array<T> {
  /** Adds everything at the end as one change. Unlike push(...items), it has no size limit. */
  addAll(items: Iterable<T>): void;
  /** Swaps the whole content as one change. Nothing reruns when the content is already the same. */
  replaceAll(items: Iterable<T>): void;
  /** Removes the first occurrence and tells whether there was one. */
  remove(item: T): boolean;
  /** Removes every match as one change and returns how many there were. */
  removeIf(predicate: (item: T, index: number) => boolean): number;
  clear(): void;
}

interface Internals {
  items: unknown[];
  source: Source;
}
type Method = (this: unknown[], ...args: any[]) => unknown;

/** From the proxy the user holds to its plain array. */
const internals = new WeakMap<object, Internals>();
const of = (list: unknown[]): Internals => internals.get(list)!;

/** Methods run on the plain array, so a loop costs one tracked read instead of one per item. */
const methods: Record<PropertyKey, Method> = Object.create(null);

const plain = Array.prototype as unknown as Record<PropertyKey, Method>;

const READS = [
  "at", "concat", "entries", "includes", "indexOf", "join", "keys", "lastIndexOf", "slice", "toLocaleString",
  "toReversed", "toSorted", "toSpliced", "toString", "values", "with", "flat", Symbol.iterator,
];
for (const name of READS) {
  const method = plain[name];
  if (!method) continue; // missing in older browsers, and then missing here as well
  methods[name] = function (...args) {
    const { items, source } = of(this);
    source.track();
    return method.apply(items, args);
  };
}

const CALLBACK_READS = ["every", "filter", "find", "findIndex", "findLast", "findLastIndex", "flatMap", "forEach", "map", "some"];
for (const name of CALLBACK_READS) {
  const method = plain[name];
  if (!method) continue;
  methods[name] = function (callback: (...args: unknown[]) => unknown, thisArg?: unknown) {
    const { items, source } = of(this);
    source.track();
    if (typeof callback !== "function") return method.call(items, callback);
    // The callback gets the list itself: changing the plain array would go unnoticed.
    return method.call(items, (item: unknown, index: number) => callback.call(thisArg, item, index, this));
  };
}
for (const name of ["reduce", "reduceRight"]) {
  const method = plain[name];
  methods[name] = function (callback: (...args: unknown[]) => unknown, ...initial: unknown[]) {
    const { items, source } = of(this);
    source.track();
    return method.call(items, (sum: unknown, item: unknown, index: number) => callback(sum, item, index, this), ...initial);
  };
}

const sameItems = (a: unknown[], b: unknown[]): boolean => a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

for (const name of ["pop", "shift", "push", "unshift"]) {
  const method = plain[name];
  methods[name] = function (...args) {
    const { items, source } = of(this);
    const before = items.length;
    const result = method.apply(items, args);
    if (items.length !== before) source.emitChange();
    return result;
  };
}
methods.splice = function (...args) {
  const { items, source } = of(this);
  const removed = plain.splice.apply(items, args) as unknown[];
  if (removed.length || args.length > 2) source.emitChange();
  return removed;
};
for (const name of ["sort", "reverse", "fill", "copyWithin"]) {
  const method = plain[name];
  methods[name] = function (...args) {
    const { items, source } = of(this);
    const before = items.slice();
    method.apply(items, args);
    if (!sameItems(before, items)) source.emitChange();
    return this;
  };
}

const append = (items: unknown[], added: Iterable<unknown>): void => {
  for (const item of added) items.push(item);
};
methods.addAll = function (added: Iterable<unknown>) {
  const { items, source } = of(this);
  const copy = [...added]; // may be this very list
  append(items, copy);
  if (copy.length) source.emitChange();
};
methods.replaceAll = function (next: Iterable<unknown>) {
  const { items, source } = of(this);
  const copy = [...next];
  if (sameItems(items, copy)) return;
  items.length = 0;
  append(items, copy);
  source.emitChange();
};
methods.remove = function (item: unknown) {
  const { items, source } = of(this);
  const index = items.indexOf(item);
  if (index < 0) return false;
  items.splice(index, 1);
  source.emitChange();
  return true;
};
methods.removeIf = function (predicate: (item: unknown, index: number) => boolean) {
  const { items, source } = of(this);
  const kept = items.filter((item, index) => !predicate(item, index));
  const removed = items.length - kept.length;
  if (!removed) return 0;
  items.length = 0;
  append(items, kept);
  source.emitChange();
  return removed;
};
methods.clear = function () {
  const { items, source } = of(this);
  if (!items.length) return;
  items.length = 0;
  source.emitChange();
};

const isIndex = (name: string): boolean => {
  const first = name.charCodeAt(0);
  return first >= 48 && first <= 57;
};

/** Covers what methods cannot: list[i], list.length, assignment, and code that treats it as a plain object. */
class ListHandler implements ProxyHandler<unknown[]> {
  constructor(private readonly source: Source) {}

  get(items: unknown[], name: string | symbol): unknown {
    // Other names, such as the `equals` that skipping looks for, are not a read of the content.
    if (typeof name === "string" && (name === "length" || isIndex(name))) {
      this.source.track();
      return items[name as unknown as number];
    }
    return methods[name] ?? items[name as unknown as number];
  }
  set(items: unknown[], name: string | symbol, value: unknown): boolean {
    const target = items as unknown as Record<PropertyKey, unknown>;
    if (name in target && Object.is(target[name], value)) return true;
    target[name] = value;
    this.source.emitChange();
    return true;
  }
  deleteProperty(items: unknown[], name: string | symbol): boolean {
    if (!Reflect.has(items, name)) return true;
    const deleted = Reflect.deleteProperty(items, name);
    if (deleted) this.source.emitChange();
    return deleted;
  }
  has(items: unknown[], name: string | symbol): boolean {
    this.source.track();
    return name in items || name in methods;
  }
  ownKeys(items: unknown[]): (string | symbol)[] {
    this.source.track();
    return Reflect.ownKeys(items);
  }
}

/** Copies the items; later changes to the original are not followed. */
export const toMutableStateList = <T>(items: Iterable<T>): SnapshotStateList<T> => {
  const target = [...items];
  const source = new Source();
  const list = new Proxy(target, new ListHandler(source)) as SnapshotStateList<T>;
  internals.set(list, { items: target, source });
  return list;
};

export const mutableStateListOf = <T>(...items: T[]): SnapshotStateList<T> => toMutableStateList(items);

/** For tools: the array behind a list, and what tells its readers. */
export const internalsOf = (list: object): { readonly items: readonly unknown[]; readonly source: Source } | undefined => internals.get(list);

export const isStateList = (value: unknown): value is SnapshotStateList<unknown> =>
  typeof value === "object" && value !== null && internals.has(value);
