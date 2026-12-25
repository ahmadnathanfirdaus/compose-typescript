import type { Bounds } from "../../../animation/shared/geometry.ts";
import type { PointerOffset } from "../../../style/modifier/pointer-input.ts";

/** A copy of the list with one item in another place. Use it for onMove: `items.value = moveItem(items.value, from, to)`. */
export const moveItem = <T>(items: readonly T[], from: number, to: number): T[] => {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** For every item, its place on the screen once the one at `from` is shown at `to`. */
export const placesAfterMove = (count: number, from: number, to: number): number[] => {
  const places: number[] = [];
  moveItem(Array.from({ length: count }, (_, i) => i), from, to).forEach((item, place) => { places[item] = place; });
  return places;
};

/** Places when there is room for something from another list at `gap`. That something has the last number. */
export const placesAround = (count: number, gap: number): number[] => placesAfterMove(count + 1, count, gap);

/**
 * Where something held at `start` belongs among `sizes`, the lengths of the other items in order. Every place it could
 * have is compared, whichever one it has now. So items of very different sizes do not jump back and forth below it.
 */
export const nearestSlot = (sizes: readonly number[], gap: number, start: number): number => {
  let [slot, best, distance] = [0, 0, Math.abs(start)];
  sizes.forEach((size, i) => {
    slot += size + gap;
    if (Math.abs(start - slot) < distance) [best, distance] = [i + 1, Math.abs(start - slot)];
  });
  return best;
};

const distanceTo = (b: Bounds, { x, y }: PointerOffset): number =>
  Math.hypot(Math.max(b.x - x, 0, x - b.x - b.width), Math.max(b.y - y, 0, y - b.y - b.height));

/** The cell below the pointer, or the one closest to it. -1 without cells. */
export const nearestCell = (cells: readonly Bounds[], at: PointerOffset): number => {
  let [best, lowest] = [-1, Infinity];
  cells.forEach((cell, i) => {
    const distance = distanceTo(cell, at);
    if (distance < lowest) [best, lowest] = [i, distance];
  });
  return best;
};

/** How many cells share the first line. */
export const columnsOf = (cells: readonly Bounds[]): number => {
  const next = cells.findIndex((cell) => cell.y > cells[0].y + 1);
  return next < 0 ? Math.max(1, cells.length) : next;
};
