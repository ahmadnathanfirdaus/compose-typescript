import { compositionLocalOf } from "../runtime/composition-local.ts";
import { findUnsaveable } from "./json-value.ts";

/** Saved values per place. A place can hold several, in the order they were composed. An empty list means: not saved. */
export type SavedValues = Record<string, ([saved: unknown] | [])[]>;
/** Returns what to save, or undefined for nothing. */
type Provider = () => unknown;

/** Holds restored values back until the exported HTML has been taken over. Shared by nested registries. */
export class RestoreGate {
  private waiting: (() => void)[] | null = null;

  get isClosed(): boolean {
    return this.waiting !== null;
  }
  close(): void {
    this.waiting ??= [];
  }
  whenOpen(action: () => void): void {
    this.waiting?.push(action);
  }
  open(): void {
    const waiting = this.waiting ?? [];
    this.waiting = null;
    for (const action of waiting) action();
  }
}

export const describeUnsaveable = (problem: string): string =>
  `rememberSaveable cannot save this value (${problem}). ` +
  "It can save JSON values, a mutableStateOf with a JSON value, and mutableStateListOf, MapOf, and SetOf. " +
  "For anything else, pass the saver option, or use remember.";

/** Collects the values of every rememberSaveable below it. */
export class SaveableStateRegistry {
  private readonly providers = new Map<string, Provider[]>();
  private restored: SavedValues = {};

  constructor(readonly gate = new RestoreGate()) {}

  /** Replaces the values waiting to be picked up. */
  restore(values: SavedValues): void {
    this.restored = { ...values };
  }

  /** Each saved value is handed out once. */
  consumeRestored(key: string): [saved: unknown] | [] {
    if (!Object.hasOwn(this.restored, key)) return [];
    const [first = [], ...rest] = this.restored[key];
    if (rest.length) this.restored[key] = rest;
    else delete this.restored[key];
    return first;
  }

  register(key: string, provider: Provider): () => void {
    const list = this.providers.get(key) ?? [];
    list.push(provider);
    this.providers.set(key, list);
    return () => {
      list.splice(list.indexOf(provider), 1);
      if (!list.length && this.providers.get(key) === list) this.providers.delete(key);
    };
  }

  /** Everything worth saving now, including restored values whose composable has not appeared yet. */
  performSave(): SavedValues {
    const values: SavedValues = { ...this.restored };
    for (const [key, providers] of this.providers) {
      values[key] = providers.map((provider) => this.collect(provider));
      if (values[key].every((v) => !v.length)) delete values[key];
    }
    return values;
  }

  private collect(provider: Provider): [unknown] | [] {
    const saved = provider();
    if (saved === undefined) return [];
    const problem = findUnsaveable(saved);
    if (!problem) return [saved];
    // Saving happens while the user is leaving the page, so one bad value must not stand in the way.
    if (import.meta.env.DEV) console.error(describeUnsaveable(problem));
    return [];
  }
}

/** null outside createApp(): rememberSaveable then works like remember. */
export const LocalSaveableStateRegistry = compositionLocalOf<SaveableStateRegistry | null>(() => null);
