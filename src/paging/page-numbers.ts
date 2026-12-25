/** "gap" stands for pages that are left out. */
export type PageSlot = number | "gap";

export const pageCountOf = (totalItems: number, pageSize: number): number => Math.max(1, Math.ceil(totalItems / pageSize));

/**
 * Which numbers to show: the first, the last, and `siblings` on both sides of the current one. The amount stays the
 * same on every page, so the buttons do not move away under the mouse.
 */
export const pageSlots = (page: number, pageCount: number, siblings = 1): PageSlot[] => {
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  // First, gap, siblings, current, siblings, gap, last.
  const size = siblings * 2 + 5;
  if (pageCount <= size) return range(1, pageCount);
  if (page <= siblings + 3) return [...range(1, size - 2), "gap", pageCount];
  if (page >= pageCount - siblings - 2) return [1, "gap", ...range(pageCount - size + 3, pageCount)];
  return [1, "gap", ...range(page - siblings, page + siblings), "gap", pageCount];
};
