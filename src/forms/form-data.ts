import { structuralEqualityPolicy } from "../runtime/state-policy.ts";
import type { CheckResult } from "./async-checks.ts";
import { readAt, segmentsOf } from "./form-path.ts";
import type { FormMessage } from "./form-rules.ts";
import type { ItemIds } from "./item-ids.ts";

interface Said {
  /** The message is about this value, so it goes away with the first change. */
  value: unknown;
  message: FormMessage;
  isFromSchema: boolean;
}
/** Everything a form knows, in one state, so nothing in it is ever halfway changed. The keys are those of item-ids.ts. */
export interface FormData<T> {
  values: T;
  start: T;
  ids: ItemIds;
  /** Fields whose errors are shown. */
  touched: ReadonlySet<string>;
  /** What the server said, or a schema that has to wait for something. */
  said: ReadonlyMap<string, Said>;
  checks: ReadonlyMap<string, CheckResult>;
  /** Of the form as a whole. */
  problem: FormMessage | null;
}

export const { equivalent } = structuralEqualityPolicy<unknown>();

export const without = <V>(map: ReadonlyMap<string, V>, isGone: (key: string) => boolean): ReadonlyMap<string, V> => new Map([...map].filter(([key]) => !isGone(key)));
/** Servers often write "phones[0].number". */
export const plainPath = (path: string): string => path.replace(/\[(\w+)\]/g, ".$1").replace(/^\./, "");
export const existsIn = (values: unknown, path: string): boolean => {
  const segments = segmentsOf(path);
  const parent = readAt(values, segments.slice(0, -1));
  return typeof parent === "object" && parent !== null && Object.hasOwn(parent, segments.at(-1)!);
};
/** Only the parts of a group that are different. */
export const changesIn = (start: unknown, now: unknown): unknown => {
  const isGroup = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
  if (!isGroup(start) || !isGroup(now)) return now;
  return Object.fromEntries(Object.keys(now).filter((name) => !equivalent(start[name], now[name])).map((name) => [name, changesIn(start[name], now[name])]));
};
