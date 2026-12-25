import { compositionLocalOf } from "../runtime/composition-local.ts";

export interface RetainedValue {
  keys: unknown[];
  value: unknown;
  release: () => void;
}
type Bucket = Map<string, RetainedValue[]>;

/** Pages left longest ago are let go first, so a long visit does not keep everything in memory. */
const MAX_ENTRIES = 20;

const releaseAll = (bucket: Bucket | undefined): void => {
  for (const list of bucket?.values() ?? []) for (const retained of list) retained.release();
};

/** Holds the values of pages that are out of view, per history entry. */
export class RetainedValuesStore {
  /** Entries by the order in which they were left. */
  private readonly buckets = new Map<string, { position: number; values: Bucket }>();
  private arriving: Bucket = new Map();
  private leaving: Bucket | null = null;

  /** Runs `swap`, which replaces the page. Values of the old page are kept when `from` is still reachable. */
  switchPage(from: { id: string; position: number } | null, to: string, swap: () => void): void {
    const unclaimed = this.arriving;
    this.arriving = this.buckets.get(to)?.values ?? new Map();
    this.buckets.delete(to);
    this.leaving = from && new Map();
    try {
      swap();
    } finally {
      if (from && this.leaving?.size) {
        this.releaseEntry(from.id);
        this.buckets.set(from.id, { position: from.position, values: this.leaving });
      }
      this.leaving = null;
      // Never asked for during a whole visit, so nobody will.
      releaseAll(unclaimed);
      while (this.buckets.size > MAX_ENTRIES) this.releaseEntry(this.buckets.keys().next().value!);
    }
  }

  claim(path: string): RetainedValue | undefined {
    const list = this.arriving.get(path);
    const retained = list?.shift();
    if (list && !list.length) this.arriving.delete(path);
    return retained;
  }

  /** Called when the owner of a value disappears. Outside a page change it is not coming back. */
  leave(path: string, retained: RetainedValue): void {
    if (!this.leaving) return retained.release();
    const list = this.leaving.get(path);
    if (list) list.push(retained);
    else this.leaving.set(path, [retained]);
  }

  releaseEntry(id: string): void {
    const bucket = this.buckets.get(id);
    this.buckets.delete(id);
    releaseAll(bucket?.values);
  }
  /** Opening a new page discards everything that was ahead in the history. */
  releaseAfter(position: number): void {
    for (const [id, bucket] of [...this.buckets]) if (bucket.position > position) this.releaseEntry(id);
  }
}

/** null outside createApp(): retain then works like remember. */
export const LocalRetainedValuesStore = compositionLocalOf<RetainedValuesStore | null>(() => null);
