import type { ElementRef } from "../host/types.ts";
import type { LazyItems } from "./lazy-items.ts";
import type { LazyItemKey } from "./types.ts";

/** One place in the composition that shows an item. Slots with a type show another item once theirs has scrolled away. */
export interface LazySlot {
  /** Stable for as long as the slot exists. */
  readonly id: string;
  readonly element: ElementRef;
  /** Something that belongs to the item but is an element of its own, such as the details below a table row. */
  readonly extra: ElementRef;
  /** Fills a hole before this item, where margins cannot be used. */
  readonly spacer: ElementRef;
  type: LazyItemKey | undefined;
  key: LazyItemKey;
  place: number;
  isHeader: boolean;
  /** false while it waits to be used again, with its elements off the page. */
  isShown: boolean;
  /** Items before this one are left out. */
  hasHole: boolean;
}

/** Elements to keep per type for the next items. */
const POOL_SIZE = 6;

/** Decides which slot shows which item. */
export class LazySlots {
  private nextId = 0;
  shown: LazySlot[] = [];
  private pool: LazySlot[] = [];

  /** All slots to compose: the shown ones in order, then those that wait. `reuse` is off while the list itself changes. */
  assign(items: LazyItems, places: readonly number[], reuse: boolean): LazySlot[] {
    const left = new Map(this.shown.map((slot) => [slot.key, slot]));
    const kept = places.map((place) => {
      const key = items.keyAt(place);
      const slot = left.get(key);
      left.delete(key);
      return slot;
    });
    const free = reuse ? [...this.pool, ...left.values()].filter((slot) => slot.type !== undefined) : [];

    this.shown = places.map((place, i) => {
      const [key, type] = [items.keyAt(place), items.typeAt(place)];
      const slot = kept[i] ?? this.take(free, type) ?? this.create(key, type);
      return Object.assign(slot, {
        key, type, place, isShown: true, isHeader: items.isHeader(place), hasHole: place > 0 && places[i - 1] !== place - 1,
      });
    });

    const waiting = new Map<LazyItemKey, number>();
    this.pool = free.filter((slot) => {
      const count = waiting.get(slot.type!) ?? 0;
      waiting.set(slot.type!, count + 1);
      slot.isShown = false;
      return count < POOL_SIZE;
    });
    return [...this.shown, ...this.pool];
  }

  private take(free: LazySlot[], type: LazyItemKey | undefined): LazySlot | undefined {
    if (type === undefined) return undefined;
    const at = free.findIndex((slot) => slot.type === type);
    return at < 0 ? undefined : free.splice(at, 1)[0];
  }
  private create(key: LazyItemKey, type: LazyItemKey | undefined): LazySlot {
    return {
      // Without a type, an item that comes back on the page is a new one.
      id: type === undefined ? `${typeof key}:${key}` : `#${this.nextId++}`,
      type, key, place: 0, isHeader: false, isShown: true, hasHole: false,
      element: { current: null }, extra: { current: null }, spacer: { current: null },
    };
  }
}
