import { segmentsOf } from "./form-path.ts";

/**
 * What is known about a field, such as its error, is kept under a key instead of its path. In a key, an item of a list
 * has a number of its own: "phones.#7.number". So all of that moves along when the item moves.
 *
 * Here are the numbers of lists that people changed, by the key of the list. Others are numbered in order.
 */
export type ItemIds = Readonly<Record<string, readonly number[]>>;

/** The list can have become longer or shorter in another way than by adding and removing. */
export const idsOf = (ids: ItemIds, listKey: string, length: number): readonly number[] => {
  const known = ids[listKey] ?? [];
  if (known.length === length) return known;
  if (known.length > length) return known.slice(0, length);
  const next = Math.max(-1, ...known) + 1;
  return [...known, ...Array.from({ length: length - known.length }, (_, i) => next + i)];
};

/** null when there is no such item. */
export const keyOfPath = (values: unknown, ids: ItemIds, path: string): string | null => {
  let value = values;
  let key = "";
  for (const name of segmentsOf(path)) {
    let part = name;
    if (Array.isArray(value)) {
      const id = idsOf(ids, key, value.length)[Number(name)];
      if (id === undefined) return null;
      part = `#${id}`;
    }
    value = (value as Record<string, unknown> | null | undefined)?.[name];
    key = key ? `${key}.${part}` : part;
  }
  return key;
};

/** Where the field is now. null once its item was removed. */
export const pathOfKey = (values: unknown, ids: ItemIds, key: string): string | null => {
  let value = values;
  const path: string[] = [];
  const parts = segmentsOf(key);
  for (const [i, part] of parts.entries()) {
    let name = part;
    if (part.startsWith("#")) {
      const at = Array.isArray(value) ? idsOf(ids, parts.slice(0, i).join("."), value.length).indexOf(Number(part.slice(1))) : -1;
      if (at < 0) return null;
      name = String(at);
    }
    value = (value as Record<string, unknown> | null | undefined)?.[name];
    path.push(name);
  }
  return path.join(".");
};

/** "phones.#7.number" has the rules of "phones.*.number". */
export const patternOf = (key: string): string => key.replace(/#\d+/g, "*");

/** Every path that a pattern stands for right now. */
export const pathsFor = (values: unknown, pattern: string): string[] => {
  const walk = (value: unknown, [name, ...rest]: string[], before: string[]): string[] => {
    if (name === undefined) return [before.join(".")];
    if (name === "*") return Array.isArray(value) ? value.flatMap((item, i) => walk(item, rest, [...before, String(i)])) : [];
    // A part that may be missing, such as an address nobody asked for, has no wrong fields either.
    if (value === null || value === undefined) return [];
    return walk((value as Record<string, unknown>)[name], rest, [...before, name]);
  };
  return walk(values, segmentsOf(pattern), []);
};

/** Every place in the form that has a value, lists and groups included. */
export const allPaths = (value: unknown, before = ""): string[] => {
  const isGroup = typeof value === "object" && value !== null && (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype);
  return [before, ...(isGroup ? Object.entries(value).flatMap(([name, part]) => allPaths(part, before ? `${before}.${name}` : name)) : [])];
};
