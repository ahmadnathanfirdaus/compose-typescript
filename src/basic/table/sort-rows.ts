/** What rows can be sorted by. */
export type SortValue = string | number | boolean | Date | null | undefined;

export interface RowOrder<T> {
  value?: (row: T) => SortValue;
  /** Your own order, from low to high. It takes the place of comparing the values. */
  compare?: (a: T, b: T) => number;
  descending?: boolean;
}

const asText = (value: SortValue): string => (value === null || value === undefined ? "" : String(value));
const isNothing = (value: SortValue): boolean =>
  value === null || value === undefined || value === "" || (typeof value !== "string" && Number.isNaN(Number(value)));

/**
 * Rows in the order that people of this language expect: "a10" after "a9", and accents next to their letters. The first
 * order counts most. Rows without a value come last in both directions, because nobody looks for them first.
 */
export const sortRowsBy = <T>(rows: readonly T[], orders: readonly RowOrder<T>[], locale: string): readonly T[] => {
  if (!orders.length) return rows;
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  const compare = (a: SortValue, b: SortValue): number =>
    typeof a === typeof b && typeof a !== "string" ? Number(a) - Number(b) : collator.compare(asText(a), asText(b));
  // Values are read once per row: they can be expensive to make.
  const entries = rows.map((row) => ({ row, values: orders.map(({ value }) => value?.(row)) }));
  entries.sort((a, b) => {
    for (const [i, { compare: own, descending }] of orders.entries()) {
      const [x, y] = [a.values[i], b.values[i]];
      if (!own) {
        const [noX, noY] = [isNothing(x), isNothing(y)];
        if (noX && noY) continue;
        if (noX || noY) return noX ? 1 : -1;
      }
      const result = own ? own(a.row, b.row) : compare(x, y);
      if (result) return descending ? -result : result;
    }
    return 0;
  });
  return entries.map(({ row }) => row);
};
