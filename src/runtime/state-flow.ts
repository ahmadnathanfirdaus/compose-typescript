/** Bridges between state and async sources. */
import { DisposableEffect, LaunchedEffect } from "./effects.ts";
import { remember } from "./remember.ts";
import { clearDeps, mutableStateOf, withObserver, type Observer, type Source, type State } from "./state.ts";

class SnapshotIterator<T> implements AsyncIterator<T, undefined>, Observer {
  deps = new Set<Source>();
  private stale = true;
  private done = false;
  private last: { value: T } | null = null;
  private changed: Promise<void> | null = null;
  private wake = () => {};

  constructor(private readonly block: () => T, private readonly signal?: AbortSignal) {
    if (signal?.aborted) this.done = true;
    else signal?.addEventListener("abort", this.close);
  }

  notify(): void {
    this.stale = true;
    this.wake();
  }

  async next(): Promise<IteratorResult<T, undefined>> {
    while (!this.done) {
      if (this.stale) {
        this.stale = false;
        clearDeps(this);
        let value: T;
        try {
          value = withObserver(this, this.block);
        } catch (e) {
          this.close();
          throw e;
        }
        if (!this.last || !Object.is(this.last.value, value)) {
          this.last = { value };
          return { done: false, value };
        }
      }
      await (this.changed ??= new Promise((resolve) => {
        this.wake = () => {
          this.changed = null;
          resolve();
        };
      }));
    }
    return { done: true, value: undefined };
  }

  async return(): Promise<IteratorResult<T, undefined>> {
    this.close();
    return { done: true, value: undefined };
  }

  private close = (): void => {
    this.done = true;
    clearDeps(this);
    this.signal?.removeEventListener("abort", this.close);
    this.wake();
  };
}

/**
 * Follows a calculation over state: yields its value now, then again each time the result changes.
 * Changes made at once arrive as one value, and a slow reader only gets the latest.
 *
 * A loop waiting for the next change does not notice that its effect was cancelled, so pass the signal:
 *   LaunchedEffect(list, async ({ signal }) => {
 *     for await (const size of snapshotFlow(() => list.length, signal)) report(size);
 *   });
 */
export const snapshotFlow = <T>(block: () => T, signal?: AbortSignal): AsyncIterable<T> => ({
  [Symbol.asyncIterator]: () => new SnapshotIterator(block, signal),
});

export interface ProduceStateScope<T> {
  /** Assigning after cancellation has no effect, so a late answer cannot replace a newer one. */
  value: T;
  /** Aborted when a key changes or the composable leaves. */
  readonly signal: AbortSignal;
}
type Producer<T> = (scope: ProduceStateScope<T>) => Promise<void> | void;

interface ProduceState {
  <T>(initial: T, producer: Producer<T>): State<T>;
  <T>(initial: T, key1: unknown, producer: Producer<T>): State<T>;
  <T>(initial: T, key1: unknown, key2: unknown, producer: Producer<T>): State<T>;
  <T>(initial: T, key1: unknown, key2: unknown, key3: unknown, producer: Producer<T>): State<T>;
}

/** State filled by async work. When a key changes the work starts over, and the last value stays until then. */
export const produceState: ProduceState = <T>(initial: T, ...args: unknown[]): State<T> => {
  const producer = args[args.length - 1] as Producer<T>;
  const state = remember(() => mutableStateOf(initial));
  LaunchedEffect("produce", ...args.slice(0, -1), ({ signal }: { signal: AbortSignal }) => producer({
    signal,
    get value() {
      return state.value;
    },
    set value(next) {
      if (!signal.aborted) state.value = next;
    },
  }));
  return state;
};

/** The smallest form of a source that pushes values; the result of subscribe() ends it. */
export interface Subscribable<T> {
  subscribe(listener: (value: T) => void): (() => void) | { unsubscribe(): void };
}
type Flow<T> = AsyncIterable<T> | Subscribable<T>;

interface CollectAsState {
  <T>(source: Flow<T>): State<T | undefined>;
  <T>(source: Flow<T>, initial: T): State<T>;
}

/** Follows a source from the moment the composable is on the page. Keep the source itself in remember(). */
export const collectAsState: CollectAsState = <T>(source: Flow<T>, initial?: T): State<T | undefined> => {
  const state = remember(() => mutableStateOf<T | undefined>(initial));
  DisposableEffect(source, () => {
    let active = true;
    if ("subscribe" in source) {
      const subscription = source.subscribe((value) => {
        if (active) state.value = value;
      });
      return () => {
        active = false;
        if (typeof subscription === "function") subscription();
        else subscription.unsubscribe();
      };
    }
    const iterator = source[Symbol.asyncIterator]();
    const collect = async () => {
      try {
        while (active) {
          const { done, value } = await iterator.next();
          if (done || !active) return;
          state.value = value;
        }
      } catch (e) {
        if (active) throw e;
      }
    };
    void collect();
    return () => {
      active = false;
      // A source that fails while closing has nobody left to report to.
      iterator.return?.().catch(() => {});
    };
  });
  return state;
};
