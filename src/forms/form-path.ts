/** Values that are one field, however much is in them. */
type Whole = string | number | boolean | bigint | symbol | null | undefined | Date | Blob | ReadonlyMap<unknown, unknown> | ReadonlySet<unknown> | ((...args: never[]) => unknown);
/** Types that contain themselves would never end. */
type Less = [never, 0, 1, 2, 3, 4, 5];

type PathOf<T, Index extends string, Depth extends number = 6> = [Depth] extends [never] ? never
  : T extends Whole ? never
  : T extends readonly (infer Item)[] ? Index | `${Index}.${PathOf<Item, Index, Less[Depth]>}`
  : { [K in keyof T & string]-?: K | `${K}.${PathOf<T[K], Index, Less[Depth]>}` }[keyof T & string];

/** Where a value is: "email", "address.city", "phones.0.number". */
export type FieldPath<T> = PathOf<T, `${number}`>;
/** The same for rules, with a star for every item of a list: "phones.*.number". */
export type RulePath<T> = PathOf<T, "*">;

type Part<T, K extends string> = T extends readonly (infer Item)[] ? Item : T extends object ? (K extends keyof T ? T[K] : never) : never;
/** The type of the value at a path. */
export type ValueAt<T, P extends string> = P extends "" ? T : P extends `${infer K}.${infer Rest}` ? ValueAt<Part<T, K>, Rest> : Part<T, P>;

export const segmentsOf = (path: string): string[] => (path ? path.split(".") : []);
export const joinPath = (...parts: string[]): string => parts.filter(Boolean).join(".");
export const isInside = (path: string, parent: string): boolean => path === parent || path.startsWith(`${parent}.`);

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

export const readAt = (root: unknown, segments: readonly string[]): unknown =>
  segments.reduce<unknown>((value, name) => (isObject(value) && Object.hasOwn(value, name) ? value[name] : undefined), root);

/** Everything around the value is new, and everything else stays the same object. */
export const writeAt = (root: unknown, segments: readonly string[], value: unknown): unknown => {
  if (!segments.length) return value;
  const [name, ...rest] = segments;
  if (Array.isArray(root)) {
    const copy = [...root];
    copy[Number(name)] = writeAt(root[Number(name)], rest, value);
    return copy;
  }
  const before = isObject(root) ? root : {};
  return { ...before, [name]: writeAt(before[name], rest, value) };
};
