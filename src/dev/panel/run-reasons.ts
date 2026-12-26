import { isForcing, sameArg, type Group } from "../../runtime/composer.ts";
import type { Source } from "../../runtime/state.ts";
import { hasSameContent } from "./same-content.ts";
import { sourceText } from "./source-text.ts";
import type { StateHome } from "./state-names.ts";

export type Reason =
  /** It came onto the page. */
  | { kind: "new" }
  | { kind: "state"; home: StateHome | null; stack: string | undefined }
  /** `isSame`: another object or list, but with the same in it. Such a run was for nothing. */
  | { kind: "argument"; name: string; isSame: boolean; isFunction: boolean }
  /** A static CompositionLocal has another value, which runs everything inside of its provider. */
  | { kind: "local" }
  | { kind: "code" }
  | { kind: "asked" };

/** What changed a state. The stack leads to the line that did. */
export interface StateChange {
  source: Source;
  error: Error;
}

const isPlain = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;

/** The skipping of the runtime puts the old object in place of an equal one, so whatever is another one now did count as changed. */
export const changedArguments = (g: Group, fn: (...args: any[]) => unknown, args: readonly unknown[]): Reason[] => {
  const { parameters } = sourceText(fn);
  const reasons: Reason[] = [];
  const add = (name: string, before: unknown, now: unknown): void => {
    const isFunction = typeof before === "function" && typeof now === "function";
    reasons.push({ kind: "argument", name, isFunction, isSame: !isFunction && hasSameContent(before, now) });
  };
  for (let i = 0; i < Math.max(args.length, g.args.length); i++) {
    const [before, now] = [g.args[i], args[i]];
    if (Object.is(before, now)) continue;
    // Arguments with names, as in Card({ post, onLike }).
    if (isPlain(before) && isPlain(now)) {
      for (const name of new Set([...Object.keys(before), ...Object.keys(now)])) if (!sameArg(before[name], now[name], 1)) add(name, before[name], now[name]);
    } else add(parameters[i] ?? `argument ${i + 1}`, before, now);
  }
  return reasons;
};

export const reasonsOf = (
  g: Group, fn: (...args: any[]) => unknown, args: readonly unknown[], changes: readonly StateChange[], nameState: (source: Source, reader: Group) => StateHome | null, isUpdatingCode: boolean,
): Reason[] => {
  if (!g.composed) return [{ kind: "new" }];
  const reasons: Reason[] = changes.map(({ source, error }) => ({ kind: "state", home: nameState(source, g), stack: error.stack }));
  reasons.push(...changedArguments(g, fn, args));
  if (reasons.length) return reasons;
  return [{ kind: isForcing() ? "local" : isUpdatingCode || g.fn !== fn ? "code" : "asked" }];
};

/** Equal for reasons that are counted together. */
export const reasonId = (reason: Reason): string => {
  if (reason.kind === "argument") return `argument:${reason.name}:${reason.isSame}`;
  if (reason.kind !== "state") return reason.kind;
  const { home } = reason;
  return home ? `state:${home.call ?? home.owner}:${home.path.join(".")}` : "state:?";
};
