import { currentGroup, slotGroup, type Group } from "./composer.ts";
import type { ErrorMoment } from "./error-report.ts";
import { sameKeys } from "./remember.ts";
import { isObserving, withObserver } from "./state.ts";

type Cleanup = (() => void) | void;

/** Overloads keep the parameter of the last function typed; the final one takes any number of keys. */
interface KeyedEffect<Block> {
  (key1: unknown, block: Block): void;
  (key1: unknown, key2: unknown, block: Block): void;
  (key1: unknown, key2: unknown, key3: unknown, block: Block): void;
  (key1: unknown, key2: unknown, key3: unknown, key4: unknown, block: Block): void;
  (...keysAndBlock: [key1: unknown, ...keys: unknown[], block: Block]): void;
}

const runEffect = (name: string, keys: unknown[], effect: () => Cleanup): void => {
  if (import.meta.env.DEV && (typeof effect !== "function" || !keys.length)) {
    throw new Error(`${name} needs at least one key, then the function: ${name}(key, () => { ... }).`);
  }
  const g = slotGroup("effect");
  if (g.slot && sameKeys(g.slot.keys, keys)) return;
  const slot: { keys: unknown[]; cleanup?: Cleanup } = { keys };
  const previous = g.slot;
  g.slot = slot;
  if (!g.root.host.interactive) return; // effects do not run during HTML export
  // Leaving happens while the parent composes; what the cleanup reads must not count as read by the parent.
  g.onDispose = () => withObserver(null, () => g.slot?.cleanup?.());
  g.root.afterCommit(() => {
    previous?.cleanup?.();
    if (!g.disposed) slot.cleanup = effect();
  });
};

/** Runs once the DOM is ready; the returned function is called when a key changes or the composable leaves. */
export const DisposableEffect: KeyedEffect<() => Cleanup> = (...args: unknown[]): void => {
  runEffect("DisposableEffect", args.slice(0, -1), args[args.length - 1] as () => Cleanup);
};

export interface LaunchedScope {
  /** Aborted when a key changes or the composable leaves. Pass it on to fetch(). */
  signal: AbortSignal;
}

/** Runs an async block; a failure after cancellation is expected and stays silent. */
const run = async (g: Group, during: ErrorMoment, signal: AbortSignal, block: () => Promise<void> | void): Promise<void> => {
  try {
    await block();
  } catch (e) {
    if (!signal.aborted && !g.root.failedLater(g, e, during)) throw e;
  }
};

/** Counterpart of LaunchedEffect: runs an async function with automatic cancellation. When it fails, the nearest ErrorBoundary steps in. */
export const LaunchedEffect: KeyedEffect<(scope: LaunchedScope) => Promise<void> | void> = (...args: unknown[]): void => {
  const block = args[args.length - 1] as (scope: LaunchedScope) => Promise<void> | void;
  const g = currentGroup("LaunchedEffect");
  runEffect("LaunchedEffect", args.slice(0, -1), typeof block !== "function" ? block : () => {
    const controller = new AbortController();
    const { signal } = controller;
    void run(g, "effect", signal, () => block({ signal }));
    return () => controller.abort();
  });
};

/** Runs after every composition of the composable that calls it, to pass state on to code outside the framework. */
export const SideEffect = (effect: () => void): void => {
  const g = currentGroup("SideEffect");
  if (!g.root.host.interactive) return;
  g.root.afterCommit(() => {
    if (g.disposed) return;
    // The same function again must not be skipped: the caller did run again.
    if (g.fn === (SideEffect as Group["fn"])) g.composed = false;
    effect();
  });
};

export interface CoroutineScope {
  /** Runs async work from an event handler. The signal is aborted by cancel() and when the composable leaves. */
  launch(block: (signal: AbortSignal) => Promise<void> | void): { cancel(): void };
}

const createCoroutineScope = (g: Group, root: AbortSignal): CoroutineScope => ({
  launch: (block) => {
    if (import.meta.env.DEV && isObserving()) {
      throw new Error("launch() cannot be called while composing. Call it from an event handler, or use LaunchedEffect.");
    }
    const job = new AbortController();
    const signal = AbortSignal.any([root, job.signal]);
    if (!signal.aborted) void run(g, "event", signal, () => block(signal));
    return { cancel: () => job.abort() };
  },
});

/** A scope for starting async work from event handlers, cancelled when the composable leaves. */
export const rememberCoroutineScope = (): CoroutineScope => {
  const g = slotGroup("scope");
  if (!g.slot) {
    const controller = new AbortController();
    g.slot = createCoroutineScope(g, controller.signal);
    g.onDispose = () => controller.abort();
  }
  return g.slot;
};
