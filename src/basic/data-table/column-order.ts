import type { DataColumn } from "./types.ts";

/** Which columns stay in view while the others scroll. null is for one that scrolls. */
export type ColumnPins = Readonly<Record<string, "start" | "end" | null>>;

/**
 * The columns as people arranged them. One that is not in `order`, because it is new, comes after the one it follows in
 * `columns`. The same array while nobody changed anything.
 */
export const arrangeColumns = <T>(columns: readonly DataColumn<T>[], order: readonly string[], pins: ColumnPins): readonly DataColumn<T>[] => {
  const isPinnedAnew = (c: DataColumn<T>) => pins[c.id] !== undefined && (pins[c.id] ?? undefined) !== c.pin;
  if (!order.length && !columns.some(isPinnedAnew)) return columns;
  const arranged = order.flatMap((id) => columns.find((c) => c.id === id) ?? []);
  if (!arranged.length) arranged.push(...columns);
  columns.forEach((column, i) => {
    if (!arranged.includes(column)) arranged.splice(i ? arranged.indexOf(columns[i - 1]) + 1 : 0, 0, column);
  });
  return arranged.map((c) => (isPinnedAnew(c) ? { ...c, pin: pins[c.id] ?? undefined } : c));
};

/** The order after moving one column next to another. */
export const movedNextTo = (ids: readonly string[], id: string, target: string, side: "before" | "after"): string[] => {
  const others = ids.filter((other) => other !== id);
  return others.toSpliced(others.indexOf(target) + (side === "after" ? 1 : 0), 0, id);
};
