import { mutableStateOf } from "../runtime/state.ts";
import type { CursorPage, LoadState, NumberedSource, PagingSource } from "./types.ts";

export type ItemKey = string | number;

/** Something that runs work and stops it later: the viewModelScope of a ViewModel, or rememberCoroutineScope(). */
export interface PagerScope {
  launch(block: (signal: AbortSignal) => Promise<void> | void): { cancel(): void };
}

export interface PagerOptions<T> {
  /** Requests stop with this scope, or when this signal is aborted. */
  scope: PagerScope | AbortSignal;
  /** For numbered pages, wrap the source: numberedPages(source, 20). */
  source: PagingSource<T>;
  itemKey: (item: T) => ItemKey;
  /** Load the next page once this many items or fewer are left below the screen. Defaults to 5. */
  prefetchDistance?: number;
  /** A first page that is already there, e.g. from load(). Without one, the pager starts loading right away. */
  initialPage?: CursorPage<T>;
  /** false waits for the first refresh(). */
  autoStart?: boolean;
}

const IDLE: LoadState = { status: "idle" };
const LOADING: LoadState = { status: "loading" };

const scopeOf = (stop: AbortSignal): PagerScope => ({
  launch: (block) => {
    const job = new AbortController();
    const signal = AbortSignal.any([stop, job.signal]);
    if (!signal.aborted) void block(signal);
    return { cancel: () => job.abort() };
  },
});

/** Lets a Pager walk through pages that have numbers. Items that moved to a later page in the meantime show up once. */
export const numberedPages = <T>(source: NumberedSource<T>, pageSize = 20): PagingSource<T> => async (cursor, signal) => {
  const wanted = cursor === null ? 1 : Number(cursor);
  const { items, totalItems } = await source(wanted, pageSize, signal);
  // An empty page ends the list, also when the total says otherwise.
  return { items, totalItems, nextCursor: items.length && wanted * pageSize < totalItems ? String(wanted + 1) : null };
};

/**
 * A list that loads page by page. All properties are state. Keep it in a ViewModel and show it with InfiniteList():
 *
 *   readonly posts = new Pager({ scope: this.viewModelScope, source: (cursor, signal) => repository.feed(cursor, signal), itemKey: (p) => p.id });
 */
export class Pager<T> {
  readonly itemKey: (item: T) => ItemKey;
  readonly prefetchDistance: number;
  private readonly scope: PagerScope;
  private readonly source: PagingSource<T>;
  private readonly list = mutableStateOf<readonly T[]>([]);
  private readonly refreshing = mutableStateOf<LoadState>(IDLE);
  private readonly appending = mutableStateOf<LoadState>(IDLE);
  private readonly next = mutableStateOf<string | null>(null);
  private readonly total = mutableStateOf<number | null>(null);
  private readonly loaded = mutableStateOf(false);
  /** At most one request runs: a refresh makes the next page of the old list pointless. */
  private job: { cancel(): void } | null = null;
  /** Changes made while a refresh is on its way. Its answer does not know about them yet. */
  private readonly removedMeanwhile = new Set<ItemKey>();
  private addedMeanwhile: T[] = [];

  constructor({ scope, source, itemKey, prefetchDistance = 5, initialPage, autoStart = true }: PagerOptions<T>) {
    this.scope = scope instanceof AbortSignal ? scopeOf(scope) : scope;
    this.source = source;
    this.itemKey = itemKey;
    this.prefetchDistance = prefetchDistance;
    if (initialPage) this.accept(initialPage, false);
    else if (autoStart) this.refresh();
  }

  get items(): readonly T[] { return this.list.value; }
  /** The first page: when starting, after refresh(), and when that failed. Old items stay until the new ones arrive. */
  get refreshState(): LoadState { return this.refreshing.value; }
  /** The next page. */
  get appendState(): LoadState { return this.appending.value; }
  /** false until the first page is there. */
  get hasLoaded(): boolean { return this.loaded.value; }
  /** There is a next page. */
  get hasMore(): boolean { return this.next.value !== null; }
  /** Loaded, and there is nothing. */
  get isEmpty(): boolean { return this.loaded.value && !this.list.value.length && !this.hasMore; }
  /** Including what is not loaded yet; null when the server does not say. */
  get totalItems(): number | null { return this.total.value; }
  get error(): unknown {
    for (const state of [this.refreshing.value, this.appending.value]) if (state.status === "error") return state.error;
    return null;
  }

  /** Starts again from the first page and keeps showing the old items in the meantime. */
  refresh = (): void => {
    this.removedMeanwhile.clear();
    this.addedMeanwhile = [];
    this.appending.value = IDLE;
    this.load(null);
  };
  /** Does nothing while something is loading, at the end, and after a failure, which waits for retry(). */
  loadMore = (): void => {
    if (this.next.value === null || this.refreshing.value.status === "loading" || this.appending.value.status !== "idle") return;
    this.load(this.next.value);
  };
  /** Repeats exactly the request that failed. */
  retry = (): void => {
    if (this.refreshing.value.status === "error") this.refresh();
    else if (this.appending.value.status === "error") this.load(this.next.value);
  };
  /** Tell the pager how far the person is. Loads the next page when the end comes near. */
  onItemVisible = (index: number): void => {
    if (index >= this.list.value.length - 1 - this.prefetchDistance) this.loadMore();
  };

  // For optimistic changes: each one gives back a function that undoes it, to call when the server says no.

  /** Adds an item at the start, or moves it there. */
  prepend(item: T): () => void {
    const itemKey = this.itemKey(item);
    const isNew = !this.list.value.some((x) => this.itemKey(x) === itemKey);
    this.removedMeanwhile.delete(itemKey);
    this.addedMeanwhile = [item, ...this.without(this.addedMeanwhile, itemKey)];
    this.list.value = [item, ...this.without(this.list.value, itemKey)];
    if (isNew) this.count(1);
    return () => { if (isNew) this.remove(itemKey); };
  }
  update(itemKey: ItemKey, change: (item: T) => T): () => void {
    const before = this.list.value.find((x) => this.itemKey(x) === itemKey);
    if (before === undefined) return () => {};
    const replace = (next: T) => {
      this.list.value = this.list.value.map((x) => (this.itemKey(x) === itemKey ? next : x));
    };
    replace(change(before));
    return () => replace(before);
  }
  remove(itemKey: ItemKey): () => void {
    const index = this.list.value.findIndex((x) => this.itemKey(x) === itemKey);
    this.removedMeanwhile.add(itemKey);
    this.addedMeanwhile = this.without(this.addedMeanwhile, itemKey);
    if (index < 0) return () => {};
    const item = this.list.value[index];
    this.list.value = this.without(this.list.value, itemKey);
    this.count(-1);
    return () => {
      this.removedMeanwhile.delete(itemKey);
      if (this.list.value.some((x) => this.itemKey(x) === itemKey)) return;
      this.list.value = this.list.value.toSpliced(index, 0, item);
      this.count(1);
    };
  }

  private without(items: readonly T[], itemKey: ItemKey): T[] {
    return items.filter((x) => this.itemKey(x) !== itemKey);
  }
  private count(change: number): void {
    if (this.total.value !== null) this.total.value += change;
  }

  private load(cursor: string | null): void {
    this.job?.cancel();
    const state = cursor === null ? this.refreshing : this.appending;
    state.value = LOADING;
    this.job = this.scope.launch(async (signal) => {
      try {
        const page = await this.source(cursor, signal);
        if (signal.aborted) return;
        this.accept(page, cursor !== null);
        state.value = IDLE;
      } catch (error) {
        if (!signal.aborted) state.value = { status: "error", error };
      }
    });
  }

  private accept(page: CursorPage<T>, isAppend: boolean): void {
    const items = new Map<ItemKey, T>();
    // What is on the page already wins: it may have changed here since.
    for (const item of isAppend ? this.list.value : []) items.set(this.itemKey(item), item);
    for (const item of page.items) {
      const itemKey = this.itemKey(item);
      if (!items.has(itemKey) && !this.removedMeanwhile.has(itemKey)) items.set(itemKey, item);
    }
    const added = isAppend ? [] : this.addedMeanwhile.filter((item) => !items.has(this.itemKey(item)));
    this.list.value = [...added, ...items.values()];
    this.next.value = page.nextCursor;
    this.total.value = page.totalItems ?? null;
    this.loaded.value = true;
  }
}
