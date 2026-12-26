/** State system: the counterpart of MutableState / derivedStateOf in Compose. */
import { referentialEqualityPolicy, type SnapshotMutationPolicy } from "./state-policy.ts";

export interface Observer {
  deps: Set<Source>;
  notify(): void;
}

let activeObserver: Observer | null = null;

export const withObserver = <T>(observer: Observer | null, block: () => T): T => {
  const prev = activeObserver;
  activeObserver = observer;
  try {
    return block();
  } finally {
    activeObserver = prev;
  }
};

/** true while something records what it reads: composition, derivedStateOf, snapshotFlow. */
export const isObserving = (): boolean => activeObserver !== null;

export const clearDeps = (observer: Observer): void => {
  const deps = [...observer.deps];
  observer.deps.clear();
  for (const d of deps) d.unsubscribe(observer);
};

/** Lets tools see what changes, before the readers hear about it. Dev only. */
export type ChangeObserver = (source: Source, readers: ReadonlySet<Observer>) => void;
let changeObserver: ChangeObserver | null = null;
export const observeChanges = (observer: ChangeObserver | null): void => {
  changeObserver = observer;
};

/** Something that can be read and can change. The state collections use one directly. */
export class Source {
  protected observers = new Set<Observer>();

  track(): void {
    if (!activeObserver) return;
    this.observers.add(activeObserver);
    activeObserver.deps.add(this);
  }

  unsubscribe(o: Observer): void {
    this.observers.delete(o);
  }

  emitChange(): void {
    if (import.meta.env.DEV && changeObserver) changeObserver(this, this.observers);
    for (const o of [...this.observers]) o.notify();
  }
}

export interface State<T> {
  readonly value: T;
}
export interface MutableState<T> extends State<T> {
  value: T;
}

class StateImpl<T> extends Source implements MutableState<T> {
  constructor(private current: T, private readonly policy: SnapshotMutationPolicy<T>) {
    super();
  }
  get value(): T {
    this.track();
    return this.current;
  }
  set value(next: T) {
    if (this.policy.equivalent(this.current, next)) return;
    this.current = next;
    this.emitChange();
  }
}

class DerivedImpl<T> extends Source implements State<T>, Observer {
  deps = new Set<Source>();
  private cached!: T;
  private stale = true;

  constructor(private readonly calculation: () => T, private readonly policy: SnapshotMutationPolicy<T>) {
    super();
  }

  private recompute(): void {
    clearDeps(this);
    this.cached = withObserver(this, this.calculation);
    this.stale = false;
  }

  get value(): T {
    this.track();
    if (this.stale) this.recompute();
    return this.cached;
  }

  notify(): void {
    if (this.observers.size === 0) {
      this.stale = true;
      return;
    }
    // Readers are only notified when the final result really changed.
    const before = this.cached;
    this.recompute();
    // An equivalent result keeps the old object, so readers that compare by reference stay calm too.
    if (this.policy.equivalent(before, this.cached)) this.cached = before;
    else this.emitChange();
  }

  override unsubscribe(o: Observer): void {
    super.unsubscribe(o);
    if (this.observers.size === 0) {
      clearDeps(this);
      this.stale = true;
    }
  }
}

export const mutableStateOf = <T>(
  initial: T,
  policy: SnapshotMutationPolicy<T> = referentialEqualityPolicy(),
): MutableState<T> => new StateImpl(initial, policy);

export const derivedStateOf = <T>(
  calculation: () => T,
  policy: SnapshotMutationPolicy<T> = referentialEqualityPolicy(),
): State<T> => new DerivedImpl(calculation, policy);

export const isMutableState = (value: unknown): value is MutableState<unknown> => value instanceof StateImpl;

/** For tools: what a state holds, without counting as a read and without running a calculation. Null for anything else. */
export const peekState = (value: unknown): { value: unknown; isStale: boolean; isDerived: boolean } | null => {
  if (value instanceof StateImpl) return { value: value["current"], isStale: false, isDerived: false };
  if (value instanceof DerivedImpl) return { value: value["cached"], isStale: value["stale"], isDerived: true };
  return null;
};
