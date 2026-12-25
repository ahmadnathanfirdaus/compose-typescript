import type { SortOrder } from "../../paging/remember-pagination.ts";
import type { CellValue, DataColumn, NumberRange } from "./types.ts";

/** Without capitals and accents: "Ngurah Rai" is found with "ngurah", "Malmö" with "malmo". */
const plain = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const wordsOf = (text: string): string[] => plain(text).split(/\s+/).filter(Boolean);

export const textOf = (value: CellValue): string => {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  return String(value);
};

export const canSort = <T>(column: DataColumn<T>): boolean => column.sortable !== false && Boolean(column.value ?? column.compare);

/** Every word has to be somewhere in the row. */
export const searchRows = <T>(rows: readonly T[], columns: readonly DataColumn<T>[], query: string): readonly T[] => {
  const words = wordsOf(query);
  const searched = columns.filter((c) => c.value && c.searchable !== false);
  if (!words.length || !searched.length) return rows;
  return rows.filter((row) => {
    // A character that nobody types keeps words from running over into the next column.
    const text = plain(searched.map((c) => textOf(c.value!(row))).join("\n"));
    return words.every((word) => text.includes(word));
  });
};

/** Whether a filter leaves everything through. */
export const isBlank = (value: unknown): boolean =>
  value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length) ||
  (typeof value === "object" && !Array.isArray(value) && Object.values(value as object).every((v) => v === undefined));

const matches = <T>(row: T, column: DataColumn<T>, wanted: unknown): boolean => {
  const { filter } = column;
  if (!filter) return true;
  if (filter.type === "custom") return filter.matches(row, wanted);
  const value = column.value?.(row);
  if (filter.type === "text") return wordsOf(String(wanted)).every((word) => plain(textOf(value)).includes(word));
  if (filter.type === "choice") return (wanted as string[]).includes(textOf(value));
  if (filter.type === "boolean") return Boolean(value) === wanted;
  const { min = -Infinity, max = Infinity } = wanted as NumberRange;
  const number = value instanceof Date ? value.getTime() : typeof value === "number" ? value : NaN;
  return number >= min && number <= max;
};
export const filterRows = <T>(rows: readonly T[], columns: readonly DataColumn<T>[], filters: Readonly<Record<string, unknown>>): readonly T[] => {
  const active = columns.filter((c) => c.filter && !isBlank(filters[c.id]));
  return active.length ? rows.filter((row) => active.every((c) => matches(row, c, filters[c.id]))) : rows;
};

const comparator = (locale: string) => {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  return (a: CellValue, b: CellValue): number => {
    if (typeof a === "string" && typeof b === "string") return collator.compare(a, b);
    if (typeof a === typeof b) return Number(a) - Number(b);
    return collator.compare(textOf(a), textOf(b));
  };
};
const isNothing = (value: CellValue): boolean =>
  value === null || value === undefined || value === "" || (typeof value !== "string" && Number.isNaN(Number(value)));

/** Rows without a value come last in both directions, because nobody looks for them first. */
export const sortRows = <T>(rows: readonly T[], columns: readonly DataColumn<T>[], sort: readonly SortOrder[], locale: string): readonly T[] => {
  const orders = sort.flatMap(({ column: id, descending }) => {
    const column = columns.find((c) => c.id === id);
    return column && canSort(column) ? [{ column, descending }] : [];
  });
  if (!orders.length) return rows;
  const compare = comparator(locale);
  // Values are read once per row: they can be expensive to make.
  const entries = rows.map((row) => ({ row, values: orders.map(({ column }) => column.value?.(row)) }));
  entries.sort((a, b) => {
    for (let i = 0; i < orders.length; i++) {
      const { column, descending } = orders[i];
      const [x, y] = [a.values[i], b.values[i]];
      if (!column.compare) {
        const [noX, noY] = [isNothing(x), isNothing(y)];
        if (noX && noY) continue;
        if (noX || noY) return noX ? 1 : -1;
      }
      const result = column.compare ? column.compare(a.row, b.row) : compare(x, y);
      if (result) return descending ? -result : result;
    }
    return 0;
  });
  return entries.map(({ row }) => row);
};

/**
 * The order after pressing a header: first one way, then the other, then none. `keepOthers` adds it behind the columns
 * that are sorted already.
 */
export const nextSort = <T>(sort: readonly SortOrder[], column: DataColumn<T>, keepOthers: boolean, canBeNone = true): SortOrder[] => {
  const first = column.descendingFirst ?? false;
  const at = sort.findIndex((s) => s.column === column.id);
  const next = at < 0 ? { column: column.id, descending: first }
    : sort[at].descending === first || !canBeNone ? { column: column.id, descending: !sort[at].descending } : null;
  if (!keepOthers) return next ? [next] : [];
  if (at < 0) return [...sort, next!];
  return next ? sort.with(at, next) : sort.toSpliced(at, 1);
};
