/** "gap" stands for pages that are left out. */
export type PageSlot = number | "gap";

export const pageCountOf = (totalItems: number, pageSize: number): number => Math.max(1, Math.ceil(totalItems / pageSize));

/**
 * Which numbers to show: `siblings` on both sides of the current one, and `boundaries` at both ends. The amount stays the same on every
 * page, so the buttons do not move away under the mouse.
 */
export const pageSlots = (page: number, pageCount: number, siblings = 1, boundaries = 1): PageSlot[] => {
  const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
  // Both ends, the current one with its siblings, and two places for a gap, or for the one page that a gap would stand for.
  const size = siblings * 2 + 3 + boundaries * 2;
  if (pageCount <= size) return range(1, pageCount);
  const [start, end] = [range(1, boundaries), range(pageCount - boundaries + 1, pageCount)];
  const near = size - boundaries - 1;
  if (page <= boundaries + siblings + 2) return [...range(1, near), "gap", ...end];
  if (page >= pageCount - boundaries - siblings - 1) return [...start, "gap", ...range(pageCount - near + 1, pageCount)];
  return [...start, "gap", ...range(page - siblings, page + siblings), "gap", ...end];
};
