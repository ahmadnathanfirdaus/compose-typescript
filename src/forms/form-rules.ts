import { readAt, segmentsOf } from "./form-path.ts";

/** Text for people. As a function it is asked for again each time it is shown, for apps whose language can change. */
export type FormMessage = string | (() => string);
export const textOf = (message: FormMessage): string => (typeof message === "function" ? message() : message);

export interface RuleContext<T = unknown> {
  /** Everything in the form. The rule runs again when any of it changes. */
  values: T;
  path: string;
  /** The value of the field with this name in the same object, or in the same item of a list. */
  sibling: (name: string) => unknown;
}
/** What is wrong with a value, or null. It has to be quick and without side effects, because it runs often. */
export type Rule<V = unknown, T = unknown> = (value: V, context: RuleContext<T>) => FormMessage | null | undefined | false;

export interface AsyncRuleContext {
  /** Aborted once the value changed, or the form is gone. Pass it on to fetch(). */
  signal: AbortSignal;
}
/** A rule that has to ask somebody. See Rules.async(). */
export interface AsyncRule<V = unknown> {
  readonly delay: number;
  readonly check: (value: V, context: AsyncRuleContext) => Promise<FormMessage | null | undefined | false>;
}
export type AnyRule<V = unknown, T = unknown> = Rule<V, T> | AsyncRule<V>;
export const isAsyncRule = (rule: AnyRule): rule is AsyncRule => typeof rule !== "function";

/** Made by Rules.required(), so fields can say it to screen readers before anything is wrong. */
const REQUIRED = Symbol("required");
export const isRequiredRule = (rule: object): boolean => REQUIRED in rule;

/** Whether nothing was given: no text, nothing chosen, not agreed, or an empty list. */
export const isNothing = (value: unknown): boolean =>
  value === null || value === undefined || value === false || (typeof value === "string" && !value.trim()) || (Array.isArray(value) && !value.length);

interface Limits {
  min?: number;
  max?: number;
}
const isWithin = (number: number, { min = -Infinity, max = Infinity }: Limits): boolean => number >= min && number <= max;

// What HTML says about <input type="email">, and a domain with a dot in it, because people mean one.
const EMAIL = /^[\w.!#$%&'*+/=?^`{|}~-]+@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)+$/i;

/**
 * Ready rules. Every one takes the text to show, because the framework does not know the language:
 *
 *   rules: { email: [Rules.required("We need this to answer you."), Rules.email("This is not an email address.")] }
 *
 * All but required() let an empty field through, so a field that may stay empty needs nothing else.
 */
export const Rules = {
  /** Something has to be given. A checkbox has to be on. */
  required: (message: FormMessage): Rule => Object.assign((value: unknown) => isNothing(value) && message, { [REQUIRED]: true }),
  /** How many characters, or how many items in a list. Characters are counted as people see them. */
  length: (limits: Limits, message: FormMessage): Rule<string | readonly unknown[] | null | undefined> => (value) =>
    value != null && value.length > 0 && !isWithin(typeof value === "string" ? [...value].length : value.length, limits) && message,
  /** Of a number, or of a text with a number in it. For dates there are `min` and `max` of the date fields. */
  range: (limits: Limits, message: FormMessage): Rule<number | string | null | undefined> => (value) =>
    !isNothing(value) && !isWithin(Number(value), limits) && message,
  /** The whole text has to fit. */
  pattern: (pattern: RegExp, message: FormMessage): Rule<string | null | undefined> => {
    const whole = new RegExp(`^(?:${pattern.source})$`, pattern.flags.replace(/[gy]/g, ""));
    return (value) => !isNothing(value) && !whole.test(value!) && message;
  },
  email: (message: FormMessage): Rule<string | null | undefined> => (value) => !isNothing(value) && !EMAIL.test(value!.trim()) && message,
  /** The same as the field with this name next to it, such as a password that is typed twice. */
  matches: (name: string, message: FormMessage): Rule => (value, { sibling }) => value !== sibling(name) && message,
  /**
   * A rule that asks a server. It waits until people pause, runs after all other rules of the field are fine, and is
   * cancelled when the value changes meanwhile:
   *
   *   Rules.async(async (name, { signal }) => ((await api.isTaken(name, signal)) ? "This name is taken." : null))
   *
   * For another kind of value, say which: Rules.async<number>(...).
   */
  async: <V = string>(check: (value: V, context: AsyncRuleContext) => Promise<FormMessage | null | undefined | false>, { delay = 400 }: { /** ms */ delay?: number } = {}): AsyncRule<V> => ({ check, delay }),
};

/** The first thing that is wrong, from the rules that answer right away. */
export const firstProblem = (rules: readonly AnyRule[], values: unknown, path: string): FormMessage | null => {
  if (!rules.length) return null;
  const segments = segmentsOf(path);
  const context: RuleContext = { values, path, sibling: (name) => readAt(values, [...segments.slice(0, -1), name]) };
  const value = readAt(values, segments);
  for (const rule of rules) {
    const problem = isAsyncRule(rule) ? null : rule(value, context);
    if (problem) return problem;
  }
  return null;
};
