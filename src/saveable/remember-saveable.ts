import { currentGroup, slotGroup } from "../runtime/composer.ts";
import { sameKeys } from "../runtime/remember.ts";
import { Source, withObserver, type MutableState } from "../runtime/state.ts";
import { compositionPath } from "./composition-path.ts";
import { findUnsaveable } from "./json-value.ts";
import { describeUnsaveable, LocalSaveableStateRegistry, type SaveableStateRegistry } from "./registry.ts";
import { applyRestored, autoSaver, mutableStateSaver, type Saver } from "./saver.ts";

export interface SaveableOptions<T> {
  /** How to turn the value into JSON. The default handles JSON values and state holding them. */
  saver?: Saver<T, any>;
  /** For a mutableStateOf whose content needs its own saver. */
  stateSaver?: T extends MutableState<infer V> ? Saver<V, any> : never;
  /** Name to save under, unique on the page. By default the place in the code decides. */
  key?: string;
}

interface RememberSaveable {
  <T>(init: () => T, options?: SaveableOptions<T>): T;
  <T>(input1: unknown, init: () => T, options?: SaveableOptions<T>): T;
  <T>(input1: unknown, input2: unknown, init: () => T, options?: SaveableOptions<T>): T;
  <T>(input1: unknown, input2: unknown, input3: unknown, init: () => T, options?: SaveableOptions<T>): T;
}

interface Slot<T> {
  inputs: unknown[];
  value: T;
  saver: Saver<T, any>;
  /** Tells the composable that the value itself was replaced after hydration. */
  replaced: Source;
  registry: SaveableStateRegistry | null;
  unregister?: () => void;
}

const quietly = <T>(block: () => T): T => withObserver(null, block);

/**
 * Like remember, but the value comes back after a reload and when the user returns with back or forward.
 *
 * Lifetime: it belongs to one entry of the browser history. Opening the same page again through a link starts clean.
 * It is lost when the composable leaves while its page stays (see rememberSaveableStateHolder), when the tab closes,
 * and when a new version of the site is deployed.
 *
 * On a page exported to HTML the saved value appears right after hydration, so effects may first see the initial one.
 * `init` always runs; state it creates is filled in rather than replaced.
 * Values sit unencrypted in sessionStorage, so keep passwords and tokens in remember.
 *
 *   const draft = rememberSaveable(() => mutableStateOf(""));
 *   const filter = rememberSaveable(userId, () => new Filter(), { saver: filterSaver, key: "filter" });
 */
export const rememberSaveable: RememberSaveable = <T>(...args: unknown[]): T => {
  const last = args[args.length - 1];
  const options = (typeof last === "function" ? {} : last) as SaveableOptions<T>;
  const initAt = args.length - (typeof last === "function" ? 1 : 2);
  const init = args[initAt] as () => T;
  const inputs = args.slice(0, initAt);

  const path = currentGroup("rememberSaveable()");
  const registry = LocalSaveableStateRegistry.current;
  const g = slotGroup("saveable");
  let slot = g.slot as Slot<T> | undefined;
  const saver = options.stateSaver
    ? (mutableStateSaver(options.stateSaver as Saver<unknown>) as unknown as Saver<T>)
    : options.saver ?? autoSaver<T>();

  const create = (): T => {
    const value = quietly(init);
    if (import.meta.env.DEV) {
      const saved = quietly(() => saver.save(value));
      const problem = saved === undefined ? null : findUnsaveable(saved);
      if (problem) throw new Error(describeUnsaveable(problem));
    }
    return value;
  };

  const connect = (target: Slot<T>): void => {
    target.unregister?.();
    target.registry = registry;
    if (!registry) return;
    const key = options.key ?? compositionPath(path);
    const restore = () => {
      const [saved] = registry.consumeRestored(key);
      if (saved === undefined) return;
      const before = target.value;
      target.value = quietly(() => applyRestored(before, target.saver.restore(saved)));
      if (!Object.is(before, target.value)) target.replaced.emitChange();
    };
    if (registry.gate.isClosed) registry.gate.whenOpen(() => { if (!g.disposed) restore(); });
    else restore();
    target.unregister = registry.register(key, () => quietly(() => target.saver.save(target.value)));
  };

  if (!slot) {
    slot = g.slot = { inputs, value: create(), saver, replaced: new Source(), registry: null } satisfies Slot<T>;
    g.onDispose = () => (g.slot as Slot<T>).unregister?.();
    connect(slot);
  } else {
    slot.saver = saver;
    if (!sameKeys(slot.inputs, inputs)) {
      slot.inputs = inputs;
      slot.value = create();
    }
    if (slot.registry !== registry) connect(slot);
  }
  slot.replaced.track();
  return slot.value;
};
