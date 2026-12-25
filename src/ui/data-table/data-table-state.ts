import type { LazyItemKey } from "../../lazy/types.ts";
import type { SortOrder } from "../../paging/remember-pagination.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { rememberSaveable } from "../../saveable/remember-saveable.ts";
import { ADOPT, type Saver } from "../../saveable/saver.ts";
import { NOTHING, rangeBetween, select, type Selection } from "./selection.ts";
import { isBlank } from "./table-query.ts";
import type { DataTableQuery } from "./types.ts";

export type TableDensity = "comfortable" | "compact";

export interface DataTableStateOptions {
  /** Remembers widths, hidden columns, and the density on this device under this name. */
  storageKey?: string;
  initialSort?: readonly SortOrder[];
  /** For local paging. Defaults to 20. */
  initialPageSize?: number;
  initialDensity?: TableDensity;
}

/** Comes back with the back button and after a reload. */
interface Visit extends DataTableQuery {
  page: number;
  pageSize: number;
}
/** Stays on this device. */
interface Setup {
  widths: Record<string, number>;
  hidden: Record<string, boolean>;
  density: TableDensity;
}

const STORAGE = "compose-typescript:table:";
const readSetup = (key: string): Partial<Setup> => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE + key) ?? "{}") as Partial<Setup> | null;
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    // Storage can be blocked, and its content can come from anywhere.
    return {};
  }
};
const writeSetup = (key: string, setup: Setup): void => {
  try {
    localStorage.setItem(STORAGE + key, JSON.stringify(setup));
  } catch { /* The table works the same without it. */ }
};

/** Everything people change about a DataTable. All values are state. */
export class DataTableState {
  private readonly visit;
  private readonly setup;
  private readonly chosen = mutableStateOf<Selection>(NOTHING);
  private readonly open = mutableStateOf<ReadonlySet<LazyItemKey>>(new Set());
  /** Where a range starts when Shift is held. */
  private lastSelected: LazyItemKey | null = null;
  private storageKey: string | undefined;

  constructor({ storageKey, initialSort = [], initialPageSize = 20, initialDensity = "comfortable" }: DataTableStateOptions = {}) {
    this.storageKey = storageKey;
    this.visit = mutableStateOf<Visit>({ search: "", filters: {}, sort: initialSort, page: 1, pageSize: initialPageSize });
    this.setup = mutableStateOf<Setup>({ widths: {}, hidden: {}, density: initialDensity });
  }

  get search(): string { return this.visit.value.search; }
  get filters(): Readonly<Record<string, unknown>> { return this.visit.value.filters; }
  /** The first one counts most. */
  get sort(): readonly SortOrder[] { return this.visit.value.sort; }
  get page(): number { return this.visit.value.page; }
  get pageSize(): number { return this.visit.value.pageSize; }
  get activeFilterCount(): number { return Object.values(this.filters).filter((v) => !isBlank(v)).length; }

  // The rows on the first page are the ones that matter after any of these.
  setSearch(search: string): void { this.change({ search, page: 1 }); }
  setFilter(columnId: string, value: unknown): void {
    const { [columnId]: _, ...others } = this.filters;
    this.change({ filters: isBlank(value) ? others : { ...others, [columnId]: value }, page: 1 });
  }
  clearFilters(): void { this.change({ filters: {}, page: 1 }); }
  setSort(sort: readonly SortOrder[]): void { this.change({ sort, page: 1 }); }
  setPage(page: number): void { this.change({ page }); }
  /** Keeps the first row that was visible on the page. */
  setPageSize(pageSize: number): void {
    this.change({ pageSize, page: Math.floor(((this.page - 1) * this.pageSize) / pageSize) + 1 });
  }
  private change(change: Partial<Visit>): void { this.visit.value = { ...this.visit.value, ...change }; }

  get density(): TableDensity { return this.setup.value.density; }
  /** Widths in px that were set by hand, by column id. */
  get widths(): Readonly<Record<string, number>> { return this.setup.value.widths; }
  /** Columns that were hidden or shown by hand, by column id. */
  get hidden(): Readonly<Record<string, boolean>> { return this.setup.value.hidden; }
  setDensity(density: TableDensity): void { this.arrange({ density }); }
  setHidden(columnId: string, isHidden: boolean): void { this.arrange({ hidden: { ...this.hidden, [columnId]: isHidden } }); }
  /** null goes back to the width the column had. */
  setWidth(columnId: string, width: number | null): void {
    const { [columnId]: _, ...others } = this.widths;
    this.arrange({ widths: width === null ? others : { ...others, [columnId]: Math.round(width) } });
  }
  private arrange(change: Partial<Setup>): void {
    this.setup.value = { ...this.setup.value, ...change };
    if (this.storageKey) writeSetup(this.storageKey, this.setup.value);
  }
  /** Called once the table is in the browser. */
  loadSetup(): void {
    if (this.storageKey) this.setup.value = { ...this.setup.value, ...readSetup(this.storageKey) };
  }

  get selection(): Selection { return this.chosen.value; }
  get hasSelection(): boolean { return this.chosen.value.isAll || this.chosen.value.keys.size > 0; }
  /** `known` are the rows on this page. With `isRange`, everything since the last one follows. */
  toggleRow(key: LazyItemKey, on: boolean, known: readonly LazyItemKey[], isRange = false): void {
    this.chosen.value = select(this.chosen.value, isRange ? rangeBetween(known, this.lastSelected, key) : [key], on, known);
    this.lastSelected = key;
  }
  selectRows(keys: readonly LazyItemKey[], on = true, known: readonly LazyItemKey[] = keys): void {
    this.chosen.value = select(this.chosen.value, keys, on, known);
  }
  /** Everything that matches, also what only the server knows. */
  selectEverything(): void { this.chosen.value = { keys: new Set(), isAll: true }; }
  clearSelection(): void {
    this.chosen.value = NOTHING;
    this.lastSelected = null;
  }

  get expandedRows(): ReadonlySet<LazyItemKey> { return this.open.value; }
  setExpanded(key: LazyItemKey, isExpanded: boolean): void {
    const next = new Set(this.open.value);
    isExpanded ? next.add(key) : next.delete(key);
    this.open.value = next;
  }

  save(): Visit { return this.visit.value; }
  load(visit: Visit): this {
    this.visit.value = visit;
    return this;
  }
  [ADOPT](restored: DataTableState): void { this.load(restored.save()); }
}

const saver: Saver<DataTableState, Visit> = { save: (state) => state.save(), restore: (saved) => new DataTableState().load(saved) };

/**
 * Sorting, filters, and the page come back with the back button. The selection does not, because its rows can be gone.
 * Values of your own filters have to survive JSON.
 */
export const rememberDataTableState = (options: DataTableStateOptions = {}): DataTableState => {
  const state = rememberSaveable(() => new DataTableState(options), { saver });
  // Not while composing: exported HTML does not know this device.
  DisposableEffect(state, options.storageKey, () => state.loadSetup());
  return state;
};
