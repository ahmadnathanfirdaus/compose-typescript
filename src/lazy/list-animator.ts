import type { LazyItems } from "./lazy-items.ts";
import type { LazySlot } from "./lazy-slots.ts";

/** Sees the rows of a list before and after it changed, and moves them from one place to the other. */
export interface ListAnimator {
  /** Called while composing, when the old rows are still on the page. */
  capture(slots: readonly LazySlot[], items: LazyItems): void;
  /** Called when the new rows are on the page, before anything is measured. */
  hold?(list: HTMLElement): void;
  /** Called once everything is in its new place. */
  play(slots: readonly LazySlot[], items: LazyItems, list: HTMLElement): void;
}
