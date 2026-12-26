import type { LazyItemKey } from "../../lazy/types.ts";
import { textOf } from "./table-query.ts";
import type { DataColumn } from "./types.ts";

export interface RowGroup<T> {
  /** The value that its rows have in common. */
  text: string;
  /** On all pages. */
  rows: readonly T[];
}
export type TableEntry<T> = { key: LazyItemKey } & ({ group: RowGroup<T> } | { group?: undefined; row: T });

/** All groups, for rows that are sorted by this column already. */
export const groupsOf = <T>(rows: readonly T[], column: DataColumn<T>): ReadonlyMap<string, RowGroup<T>> => {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const text = textOf(column.value?.(row));
    const known = groups.get(text);
    known ? known.push(row) : groups.set(text, [row]);
  }
  return new Map([...groups].map(([text, members]) => [text, { text, rows: members }]));
};

/** What one page shows: a head wherever another group begins, and the rows of those that are open. */
export const entriesOf = <T>(
  rows: readonly T[], keys: readonly LazyItemKey[], column: DataColumn<T>, groups: ReadonlyMap<string, RowGroup<T>>, closed: ReadonlySet<string>,
): TableEntry<T>[] => {
  const entries: TableEntry<T>[] = [];
  let last: string | null = null;
  rows.forEach((row, i) => {
    const text = textOf(column.value?.(row));
    if (text !== last) entries.push({ key: `\u0000group:${text}`, group: groups.get(text)! });
    last = text;
    if (!closed.has(text)) entries.push({ key: keys[i], row });
  });
  return entries;
};
