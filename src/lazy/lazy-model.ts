import type { LazySpan } from "./types.ts";

/** px along the direction of scrolling. */
export type SizeOfItem = (place: number) => number;

/**
 * Where everything in a list is. A unit is what sits next to each other: one item, or one line of a grid.
 * Sizes are estimates until the unit was on the page once.
 */
export interface LazyModel {
  readonly count: number;
  readonly total: number;
  offsetOf(unit: number): number;
  sizeOf(unit: number): number;
  unitOf(place: number): number;
  /** First and last place in a unit. */
  placesOf(unit: number): readonly [number, number];
  /** First and last unit that touch this stretch. Always at least one. */
  between(start: number, end: number): readonly [number, number];
  /** Only with items in lanes: which one, or -1 for an item across all of them. */
  laneOf?(unit: number): number;
  /** Returns whether anything moved. */
  resize(unit: number, size: number): boolean;
}

/** Which items share a line. Items never break up: one that does not fit starts the next line. */
export const lineStarts = (count: number, columns: number, spanAt: (place: number) => LazySpan): number[] => {
  const starts: number[] = [];
  let left = 0;
  for (let place = 0; place < count; place++) {
    const span = spanAt(place);
    const wanted = span === "full" ? columns : Math.min(columns, Math.max(1, span));
    if (wanted > left) {
      starts.push(place);
      left = columns;
    }
    left -= wanted;
  }
  return starts;
};

/** The last entry that is not above `value`. */
const lastAtMost = (count: number, valueAt: (i: number) => number, value: number): number => {
  let [low, high] = [0, count - 1];
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (valueAt(middle) <= value) low = middle;
    else high = middle - 1;
  }
  return Math.max(0, low);
};

export interface LinesOptions {
  count: number;
  columns: number;
  gap: number;
  sizeOf: SizeOfItem;
  /** Only needed when items can be wider than one column. */
  spanAt?: (place: number) => LazySpan;
}

/** Lines below each other. Each is as high as its highest item. */
export class LinesModel implements LazyModel {
  readonly count: number;
  private readonly starts: number[] | null;
  private readonly sizes: Float64Array;
  private readonly offsets: Float64Array;
  /** Offsets from here on have to be added up again. */
  private validTo = 0;

  constructor(private readonly o: LinesOptions) {
    this.starts = o.spanAt && o.columns > 1 ? lineStarts(o.count, o.columns, o.spanAt) : null;
    this.count = this.starts?.length ?? Math.ceil(o.count / o.columns);
    this.sizes = new Float64Array(this.count);
    this.offsets = new Float64Array(this.count + 1);
    for (let unit = 0; unit < this.count; unit++) {
      const [first, last] = this.placesOf(unit);
      for (let place = first; place <= last; place++) this.sizes[unit] = Math.max(this.sizes[unit], o.sizeOf(place));
    }
  }

  get total(): number { return this.count ? this.offsetOf(this.count) - this.o.gap : 0; }
  offsetOf(unit: number): number {
    for (; this.validTo < unit; this.validTo++) this.offsets[this.validTo + 1] = this.offsets[this.validTo] + this.sizes[this.validTo] + this.o.gap;
    return this.offsets[unit];
  }
  sizeOf(unit: number): number { return this.sizes[unit]; }
  unitOf(place: number): number {
    return this.starts ? lastAtMost(this.count, (i) => this.starts![i], place) : Math.floor(place / this.o.columns);
  }
  placesOf(unit: number): readonly [number, number] {
    if (this.starts) return [this.starts[unit], (this.starts[unit + 1] ?? this.o.count) - 1];
    return [unit * this.o.columns, Math.min(this.o.count, (unit + 1) * this.o.columns) - 1];
  }
  between(start: number, end: number): readonly [number, number] {
    const offset = (i: number) => this.offsetOf(i);
    const first = lastAtMost(this.count, offset, start);
    return [first, Math.max(first, lastAtMost(this.count, offset, end))];
  }
  resize(unit: number, size: number): boolean {
    if (Math.abs(this.sizes[unit] - size) < 0.05) return false;
    this.sizes[unit] = size;
    this.validTo = Math.min(this.validTo, unit);
    return true;
  }
}

export interface LanesOptions extends LinesOptions {
  /** Lanes chosen before. They stay, or items would change sides once their real height is known. */
  laneBefore?: (place: number) => number | undefined;
}

/** Columns of items with their own heights. Each item goes where the most room is. */
export class LanesModel implements LazyModel {
  private readonly sizes: Float64Array;
  private readonly offsets: Float64Array;
  /** -1 goes across all lanes. */
  private readonly lanes: Int32Array;
  private readonly fixed: Uint8Array;
  private end = 0;
  private isValid = false;

  constructor(private readonly o: LanesOptions) {
    this.sizes = new Float64Array(o.count);
    this.offsets = new Float64Array(o.count);
    this.lanes = new Int32Array(o.count);
    this.fixed = new Uint8Array(o.count);
    for (let place = 0; place < o.count; place++) {
      this.sizes[place] = o.sizeOf(place);
      const lane = o.laneBefore?.(place);
      if (lane === undefined || lane >= o.columns) continue;
      this.lanes[place] = lane;
      this.fixed[place] = 1;
    }
  }

  get count(): number { return this.o.count; }
  get total(): number {
    this.layOut();
    return this.end;
  }
  offsetOf(unit: number): number {
    this.layOut();
    return this.offsets[unit];
  }
  sizeOf(unit: number): number { return this.sizes[unit]; }
  laneOf(unit: number): number {
    this.layOut();
    return this.lanes[unit];
  }
  unitOf(place: number): number { return place; }
  placesOf(unit: number): readonly [number, number] { return [unit, unit]; }
  /** Later items can sit higher than earlier ones, so every one is looked at. */
  between(start: number, end: number): readonly [number, number] {
    this.layOut();
    let [first, last] = [-1, -1];
    for (let i = 0; i < this.count; i++) {
      if (this.offsets[i] > end || this.offsets[i] + this.sizes[i] < start) continue;
      if (first < 0) first = i;
      last = i;
    }
    if (first >= 0) return [first, last];
    const edge = start > this.end ? this.count - 1 : 0;
    return [edge, edge];
  }
  resize(unit: number, size: number): boolean {
    // It has been seen in this lane.
    this.layOut();
    this.fixed[unit] = 1;
    if (Math.abs(this.sizes[unit] - size) < 0.05) return false;
    this.sizes[unit] = size;
    this.isValid = false;
    return true;
  }

  private layOut(): void {
    if (this.isValid) return;
    this.isValid = true;
    const { count, columns, gap, spanAt } = this.o;
    const ends = new Array<number>(columns).fill(0);
    for (let i = 0; i < count; i++) {
      if (spanAt?.(i) === "full") {
        const top = Math.max(...ends);
        this.lanes[i] = -1;
        this.offsets[i] = top;
        ends.fill(top + this.sizes[i] + gap);
        continue;
      }
      if (!this.fixed[i]) this.lanes[i] = ends.indexOf(Math.min(...ends));
      const lane = this.lanes[i];
      this.offsets[i] = ends[lane];
      ends[lane] += this.sizes[i] + gap;
    }
    this.end = count ? Math.max(...ends) - gap : 0;
  }
}
