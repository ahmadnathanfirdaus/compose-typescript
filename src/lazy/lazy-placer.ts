import type { LazyModel } from "./lazy-model.ts";
import type { LazySlot } from "./lazy-slots.ts";
import type { Axis } from "./scroller.ts";

export interface Placement {
  model: LazyModel;
  slots: readonly LazySlot[];
  axis: Axis;
  /** Room for items that are left out before this slot, and after the last one. Every slot of a line has the same. */
  holeBefore: (slot: LazySlot) => number;
  tail: number;
  /** How far the items sit from where the model says, towards the start. */
  drift: number;
}
/** Puts items where they belong. null leaves everything to the browser. */
export type LazyPlacer = (list: HTMLElement, placement: Placement | null, slots: readonly LazySlot[]) => void;

const set = (el: HTMLElement, name: string, value: string | null): void => {
  if (el.style.getPropertyValue(name) === (value ?? "")) return;
  if (value === null) el.style.removeProperty(name);
  else el.style.setProperty(name, value);
};
const pixels = (value: number): string | null => (value > 0.01 ? `${Math.round(value * 100) / 100}px` : null);

/** Items in normal flow. Margins stand in for what is left out, so the page works the same without this script. */
export const flowPlacer: LazyPlacer = (_, placement, slots) => {
  const [before, after] = placement?.axis === "horizontal" ? ["margin-inline-start", "margin-inline-end"] : ["margin-block-start", "margin-block-end"];
  const lastUnit = placement && slots.length ? placement.model.unitOf(slots[slots.length - 1].place) : -1;
  for (const slot of slots) {
    const el = slot.element.current;
    if (!el) continue;
    set(el, before, placement && pixels(placement.holeBefore(slot)));
    set(el, after, placement && placement.model.unitOf(slot.place) === lastUnit ? pixels(placement.tail) : null);
  }
};

/** Rows of a table cannot have margins, so rows without content fill the holes. The last one is the tail. */
export const rowPlacer = (tail: { current: HTMLElement | null }): LazyPlacer => (_, placement, slots) => {
  for (const slot of slots) {
    if (slot.spacer.current) set(slot.spacer.current, "height", placement && `${placement.holeBefore(slot)}px`);
  }
  if (tail.current) set(tail.current, "height", placement && `${placement.tail}px`);
};

/** Items of a staggered grid. The columns come from the grid itself, so they follow the width without this script. */
export const lanesPlacer: LazyPlacer = (list, placement, slots) => {
  const padding = placement ? parseFloat(getComputedStyle(list).paddingTop) || 0 : 0;
  const model = placement?.model;
  set(list, "height", placement && `${placement.model.total + padding * 2}px`);
  for (const slot of slots) {
    const el = slot.element.current;
    if (!el) continue;
    const lane = model?.laneOf?.(slot.place) ?? 0;
    set(el, "position", model ? "absolute" : null);
    set(el, "inset-inline", model ? "0px" : null);
    set(el, "top", model ? `${Math.round((model.offsetOf(slot.place) - placement!.drift + padding) * 100) / 100}px` : null);
    // An absolute element without an end line would reach to the edge of the grid.
    set(el, "grid-column", !model ? null : lane < 0 ? "1 / -1" : `${lane + 1} / ${lane + 2}`);
  }
};
