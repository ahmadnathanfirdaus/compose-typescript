/** What a value looks like and what is in it. Looking must not change anything: no getter runs, and no read counts. */
import { Source, isMutableState, peekState, withObserver } from "../../runtime/state.ts";
import { internalsOf } from "../../runtime/state-list.ts";
import { SnapshotStateMap } from "../../runtime/state-map.ts";
import { SnapshotStateSet } from "../../runtime/state-set.ts";

/** Changes the value where it is. Missing when nothing would notice the change. */
export type Change = (next: unknown) => void;
export interface Field {
  name: string;
  value: unknown;
  change?: Change;
  /** A getter, which is not called. */
  isGetter?: boolean;
}
export interface SeenValue {
  /** In one line, such as `"Ada"` or `{ id: 1, name: "Ada" }`. */
  text: string;
  kind: "text" | "number" | "boolean" | "nothing" | "function" | "object";
  /** What holds it: a state that can be changed, or one that is worked out from others. */
  holder: "state" | "derived" | null;
  /** Without the state around it. */
  plain: unknown;
  change?: Change;
  fields(): Field[];
  hasFields: boolean;
}

const isPlain = (value: object): boolean => [Object.prototype, null].includes(Object.getPrototypeOf(value) as null);
const quietly = <T>(look: () => T): T => withObserver(null, look);
const typeOf = (value: object): string => {
  const type = Object.getPrototypeOf(value)?.constructor as { name?: string } | undefined;
  return type?.name || "Object";
};

const MAX_TEXT = 80;
const cut = (text: string, length = MAX_TEXT): string => (text.length > length ? `${text.slice(0, length)}…` : text);

/** In one line. `depth` counts how far to look into objects. */
const brief = (value: unknown, depth: number): string => {
  if (typeof value === "string") return JSON.stringify(cut(value));
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "function") return `${/^class\b/.test(Function.prototype.toString.call(value)) ? "class" : "ƒ"} ${value.name || "()"}`;
  if (typeof value !== "object" || value === null) return String(value);
  const state = peekState(value);
  if (state) return state.isStale ? "(not worked out yet)" : brief(state.value, depth);
  if (typeof Element === "function" && value instanceof Element) return `<${value.localName}>`;
  if (value instanceof Error) return cut(`${value.name}: ${value.message}`);
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "Invalid Date" : value.toISOString();
  if (value instanceof Map || value instanceof Set) return `${typeOf(value)}(${quietly(() => value.size)})`;
  const list = internalsOf(value);
  const items = list?.items ?? (Array.isArray(value) ? value : null);
  if (items) {
    if (!items.length) return "[]";
    if (!depth || items.length > 5 || items.some((item) => typeof item === "object" && item)) return `${items.length} ${items.length === 1 ? "item" : "items"}`;
    return cut(`[${items.map((item) => brief(item, depth - 1)).join(", ")}]`);
  }
  if (!isPlain(value)) return typeOf(value);
  if (!depth) return "{…}";
  const parts = Object.entries(Object.getOwnPropertyDescriptors(value)).slice(0, 6).map(([name, { value: part, get }]) => `${name}: ${get ? "(…)" : brief(part, depth - 1)}`);
  return parts.length ? cut(`{ ${parts.join(", ")} }`) : "{}";
};

/** A copy with one part exchanged, since a state only notices another object. */
const withPart = (whole: object, name: string, part: unknown): object => {
  if (Array.isArray(whole)) return whole.map((item, i) => (String(i) === name ? part : item));
  return { ...whole, [name]: part };
};

const LIMIT = 200;
/** What is inside of an object. `change` is that of the object itself. */
const fieldsOf = (value: object, change?: Change): Field[] => {
  if (value instanceof SnapshotStateMap || value instanceof Map) {
    const set = value instanceof SnapshotStateMap ? (key: unknown) => (next: unknown) => void value.set(key, next) : () => undefined;
    return quietly(() => [...value.entries()].slice(0, LIMIT)).map(([key, part]) => ({ name: brief(key, 0), value: part, change: set(key) }));
  }
  if (value instanceof SnapshotStateSet || value instanceof Set) return quietly(() => [...value].slice(0, LIMIT)).map((part, i) => ({ name: String(i), value: part }));
  const list = internalsOf(value);
  if (list) return list.items.slice(0, LIMIT).map((part, i) => ({ name: String(i), value: part, change: (next) => void ((value as unknown[])[i] = next) }));
  // Something frozen or of a class is only shown: a copy of it would not be the same thing.
  const isOpen = change && (Array.isArray(value) || isPlain(value));
  return Object.entries(Object.getOwnPropertyDescriptors(value)).filter(([name]) => !(Array.isArray(value) && name === "length")).slice(0, LIMIT)
    .map(([name, { value: part, get }]) => (get ? { name, value: undefined, isGetter: true } : { name, value: part, ...(isOpen && { change: (next: unknown) => change(withPart(value, name, next)) }) }));
};

const countOf = (value: object): number =>
  value instanceof Map || value instanceof Set ? quietly(() => value.size) : (internalsOf(value)?.items.length ?? Object.getOwnPropertyNames(value).length - (Array.isArray(value) ? 1 : 0));

export const seeValue = (value: unknown, change?: Change): SeenValue => {
  const state = peekState(value);
  if (state) {
    const inside = isMutableState(value) ? seeValue(state.value, (next) => void (value.value = next)) : seeValue(state.value);
    return { ...inside, holder: state.isDerived ? "derived" : "state", ...(state.isStale && { text: "(not worked out yet)", hasFields: false }) };
  }
  const isObject = typeof value === "object" && value !== null;
  const kind = typeof value === "string" ? "text" : typeof value === "number" ? "number" : typeof value === "boolean" ? "boolean"
    : typeof value === "function" ? "function" : isObject ? "object" : "nothing";
  const isListed = isObject && (Boolean(internalsOf(value)) || value instanceof SnapshotStateMap || value instanceof SnapshotStateSet);
  return {
    text: brief(value, 1), kind, holder: isListed ? "state" : null, plain: value, change,
    fields: () => (isObject ? fieldsOf(value, change) : []),
    hasFields: isObject && !(value instanceof Date) && !(typeof Element === "function" && value instanceof Element) && countOf(value) > 0,
  };
};

/** The source that tells the readers of a value, to find out which one had changed. */
export const sourceOf = (value: unknown): Source | null => {
  if (value instanceof Source) return value;
  if (value instanceof SnapshotStateMap) return value["source"];
  if (value instanceof SnapshotStateSet) return value["source"];
  return typeof value === "object" && value ? (internalsOf(value)?.source ?? null) : null;
};
