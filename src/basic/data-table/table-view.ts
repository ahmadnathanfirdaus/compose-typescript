import type { SortOrder } from "../../paging/remember-pagination.ts";
import { structuralEqualityPolicy } from "../../runtime/state-policy.ts";
import { arrangeColumns, type ColumnPins } from "./column-order.ts";
import type { TableDensity } from "./data-table-state.ts";
import { canSort, isBlank } from "./table-query.ts";
import type { ColumnFilter, DataColumn } from "./types.ts";

/**
 * How somebody arranged a table, as one plain object: put it into localStorage, or send it to a server as JSON. What is left
 * out stays as it is when the view is shown.
 */
export interface DataTableView {
  /** Yours, for a list of views. */
  name?: string;
  search?: string;
  filters?: Readonly<Record<string, unknown>>;
  sort?: readonly SortOrder[];
  /** Column id, or null for rows without groups. */
  groupBy?: string | null;
  /** Column ids. Columns that are new since then come where they are in `columns`. */
  order?: readonly string[];
  pins?: ColumnPins;
  /** Which columns are not shown. */
  hidden?: Readonly<Record<string, boolean>>;
  /** px */
  widths?: Readonly<Record<string, number>>;
  density?: TableDensity;
}

type Columns = readonly DataColumn<any>[];
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Columns had other ids before. The newest name wins. */
const newIds = (columns: Columns): Map<string, string> => new Map(columns.flatMap((c) => (c.formerIds ?? []).map((old) => [old, c.id] as const)));
export const renameKeys = <V>(record: Readonly<Record<string, V>>, columns: Columns): Readonly<Record<string, V>> => {
  const names = newIds(columns);
  if (!Object.keys(record).some((id) => names.has(id))) return record;
  return Object.fromEntries(Object.entries(record).flatMap(([id, value]) => {
    const now = names.get(id);
    return now === undefined ? [[id, value]] : now in record ? [] : [[now, value]];
  }));
};
export const renameId = (id: string, columns: Columns): string => newIds(columns).get(id) ?? id;

/** Whether a value from an earlier version of the app still means something to this filter. */
const fitting = (filter: ColumnFilter<any>, value: unknown): unknown => {
  if (isBlank(value)) return undefined;
  if (filter.type === "custom") return value;
  if (filter.type === "text") return typeof value === "string" ? value : undefined;
  if (filter.type === "boolean") return typeof value === "boolean" ? value : undefined;
  if (filter.type === "choice") {
    // A choice that is gone could not be taken away by anybody.
    const known = Array.isArray(value) ? value.filter((choice) => filter.options.some((option) => option.value === choice)) : [];
    return known.length ? known : undefined;
  }
  return isRecord(value) && Object.values(value).every((limit) => limit === undefined || typeof limit === "number") ? value : undefined;
};

/** Takes what still fits, from a view that can be old or come from anywhere. `columns` is null while no table uses it. */
export const readView = (given: unknown, columns: Columns | null): DataTableView => {
  if (!isRecord(given)) return {};
  const all = columns ?? [];
  const find = (id: unknown) => all.find((c) => c.id === id);
  const isKnown = (id: string) => columns === null || find(id) !== undefined;
  const idOf = (id: unknown) => (typeof id === "string" ? renameId(id, all) : "");
  /** Settings by column, but only for columns that are there, and only with values that make sense. */
  const pick = <V>(record: unknown, isRight: (value: unknown) => boolean): Record<string, V> | undefined =>
    isRecord(record) ? (Object.fromEntries(Object.entries(renameKeys(record, all)).filter(([id, value]) => isKnown(id) && isRight(value))) as Record<string, V>) : undefined;

  const { search, sort, groupBy, order, density } = given;
  let filters = pick<unknown>(given.filters, (value) => !isBlank(value));
  if (columns && filters) {
    filters = Object.fromEntries(Object.entries(filters).flatMap(([id, value]) => {
      const { filter } = find(id)!;
      const wanted = filter && fitting(filter, value);
      return wanted === undefined ? [] : [[id, wanted]];
    }));
  }
  let hidden = pick<boolean>(given.hidden, (value) => typeof value === "boolean");
  // All columns that were shown are gone.
  if (columns && hidden && all.every((c) => hidden![c.id] ?? c.initiallyHidden)) hidden = {};
  const view: DataTableView = {
    search: typeof search === "string" ? search : undefined,
    filters, hidden,
    sort: Array.isArray(sort)
      ? sort.filter(isRecord).map((s) => ({ column: idOf(s.column), descending: s.descending === true })).filter((s) => s.column && (columns === null || canSort(find(s.column) ?? { id: "", header: "" })))
      : undefined,
    groupBy: groupBy === null ? null : typeof groupBy === "string" ? (isKnown(idOf(groupBy)) ? idOf(groupBy) : null) : undefined,
    order: Array.isArray(order) ? [...new Set(order.map(idOf))].filter((id) => id && isKnown(id)) : undefined,
    pins: pick(given.pins, (value) => value === "start" || value === "end" || value === null),
    widths: pick(given.widths, (value) => typeof value === "number" && Number.isFinite(value) && value > 0),
    density: density === "compact" || density === "comfortable" ? density : undefined,
  };
  return Object.fromEntries(Object.entries(view).filter(([, value]) => value !== undefined));
};

const { equivalent } = structuralEqualityPolicy<unknown>();
/** Whether the table looks like this view, also when there are more columns by now. */
export const isSameView = (view: DataTableView, now: DataTableView, columns: Columns): boolean => {
  const look = (v: DataTableView) => {
    const arranged = arrangeColumns(columns, v.order ?? [], v.pins ?? {});
    return {
      order: v.order && arranged.map((c) => c.id), pins: v.pins && Object.fromEntries(arranged.map((c) => [c.id, c.pin ?? null])),
      hidden: v.hidden && columns.map((c) => v.hidden![c.id] ?? c.initiallyHidden ?? false),
    };
  };
  const { name: _, ...wanted } = view;
  const [a, b] = [{ ...wanted, ...look(view) }, { ...now, ...look(now) }] as Record<string, unknown>[];
  return Object.keys(a).every((key) => a[key] === undefined || equivalent(a[key], b[key]));
};
