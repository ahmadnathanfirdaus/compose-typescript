import type { LazyItemKey } from "../../lazy/types.ts";
import type { SortOrder } from "../../paging/remember-pagination.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { rememberSaveable } from "../../saveable/remember-saveable.ts";
import { ADOPT, type Saver } from "../../saveable/saver.ts";
import { arrangeColumns, type ColumnPins } from "./column-order.ts";
import { NOTHING, rangeBetween, select, type Selection } from "./selection.ts";
import { isBlank } from "./table-query.ts";
import { isSameView, readView, renameId, renameKeys, type DataTableView } from "./table-view.ts";
import type { DataColumn, DataTableQuery } from "./types.ts";

export type TableDensity = "comfortable" | "compact";

export interface DataTableStateOptions {
  /** Remembers the order, widths, pinned and hidden columns, and the density on this device under this name. */
  storageKey?: string;
  initialSort?: readonly SortOrder[];
  /** For local paging. Defaults to 20. */
  initialPageSize?: number;
  initialDensity?: TableDensity;
  /** Column id. Rows with the same value are together, below a head with their number and the sums. */
  initialGroupBy?: string | null;
  /** What to begin with, e.g. the view that somebody chose as their own. What this visit or this device remembers wins. */
  initialView?: DataTableView;
}

/** Comes back with the back button and after a reload. */
interface Visit extends DataTableQuery {
  page: number;
  pageSize: number;
  groupBy?: string | null;
}
/** Stays on this device. */
interface Setup {
  widths: Record<string, number>;
  hidden: Record<string, boolean>;
  order: readonly string[];
  pins: ColumnPins;
  density: TableDensity;
}
/** What the table tells its state. */
interface Known {
  columns: readonly DataColumn<any>[];
  /** When the app keeps the order of the rows itself, as with a server. */
  sorting: { sort: readonly SortOrder[]; onSort: (sort: readonly SortOrder[]) => void } | null;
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

/** Everything people change about a table for data. All values are state. */
export class DataTableState {
  private readonly visit;
  private readonly setup;
  private readonly chosen = mutableStateOf<Selection>(NOTHING);
  private readonly open = mutableStateOf<ReadonlySet<LazyItemKey>>(new Set());
  /** Where a range starts when Shift is held. */
  private lastSelected: LazyItemKey | null = null;
  private storageKey: string | undefined;
  private readonly closed = mutableStateOf<ReadonlySet<string>>(new Set());
  private known: Known | null = null;
  /** Changes with the columns, for what shows views next to the table. */
  private readonly met = mutableStateOf("");
  /** A view from before any table was there. Which of its columns exist is only known then. */
  private early: DataTableView | null = null;
  /** For a server, once the table is on the page. */
  private wantedSort: readonly SortOrder[] | null = null;

  constructor({ storageKey, initialSort = [], initialPageSize = 20, initialDensity = "comfortable", initialGroupBy = null, initialView }: DataTableStateOptions = {}) {
    this.storageKey = storageKey;
    const { search = "", filters = {}, sort = initialSort, groupBy = initialGroupBy, widths = {}, hidden = {}, order = [], pins = {}, density = initialDensity } = readView(initialView, null);
    this.visit = mutableStateOf<Visit>({ search, filters, sort, page: 1, pageSize: initialPageSize, groupBy });
    this.setup = mutableStateOf<Setup>({ widths, hidden, order, pins, density });
    if (!initialView) return;
    this.early = initialView;
    if (initialView.sort) this.wantedSort = sort;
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
  /** Column id, or null. Only for rows that are all here. */
  get groupBy(): string | null { return this.visit.value.groupBy ?? null; }
  setGroupBy(columnId: string | null): void {
    this.closed.value = new Set();
    this.change({ groupBy: columnId, page: 1 });
  }
  /** Values whose rows are folded away. */
  get closedGroups(): ReadonlySet<string> { return this.closed.value; }
  setGroupClosed(value: string, isClosed: boolean): void {
    const next = new Set(this.closed.value);
    isClosed ? next.add(value) : next.delete(value);
    this.closed.value = next;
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
  /** Column ids, in the order people gave them. Empty while they are as in `columns`. */
  get order(): readonly string[] { return this.setup.value.order; }
  setOrder(columnIds: readonly string[]): void { this.arrange({ order: columnIds }); }
  /** Columns that were pinned or unpinned by hand, by column id. */
  get pins(): ColumnPins { return this.setup.value.pins; }
  /** Keeps a column in view at the start or the end. null lets it scroll with the others. */
  setPin(columnId: string, pin: "start" | "end" | null): void { this.arrange({ pins: { ...this.pins, [columnId]: pin } }); }

  /** Everything people arranged and searched for, as one plain object to keep. See showView(). */
  saveView(name?: string): DataTableView {
    void this.met.value;
    const { search, filters, groupBy, density, widths } = this;
    const columns = this.known?.columns ?? [];
    const arranged = arrangeColumns(columns, this.order, this.pins);
    return {
      ...(name !== undefined && { name }), search, filters, groupBy, density, widths, sort: this.known?.sorting?.sort ?? this.sort,
      // Said for every column, so the view stays the same when the app changes what a column begins with.
      ...(columns.length ? {
        order: arranged.map((c) => c.id), pins: Object.fromEntries(arranged.map((c) => [c.id, c.pin ?? null])),
        hidden: Object.fromEntries(columns.map((c) => [c.id, this.hidden[c.id] ?? c.initiallyHidden ?? false])),
      } : { order: this.order, pins: this.pins, hidden: this.hidden }),
    };
  }
  /** Puts a view back, as far as its columns still exist. See `formerIds` of a column for one that has another id now. */
  showView(view: DataTableView): void {
    if (!this.known) this.early = view;
    const { search, filters, sort, groupBy, ...setup } = readView(view, this.known?.columns ?? null);
    const { name: _, ...arranged } = setup;
    this.closed.value = new Set();
    this.change({ ...(search !== undefined && { search }), ...(filters && { filters }), ...(sort && { sort }), ...(groupBy !== undefined && { groupBy }), page: 1 });
    this.arrange(arranged as Partial<Setup>);
    if (sort && this.known?.sorting) this.known.sorting.onSort(sort);
    else if (sort) this.wantedSort = sort;
  }
  /** Whether the table is as in this view, e.g. to mark it in a list, or to offer saving the changes. */
  isShowing(view: DataTableView): boolean {
    const { columns = null } = this.known ?? {};
    return isSameView(readView(view, columns), this.saveView(), columns ?? []);
  }

  /** Not public: called by the table while it composes. */
  meet(known: Known): void {
    const { early } = this;
    if (early) {
      // The order goes to a server only once the table is on the page.
      const { widths, hidden, order, pins, density, filters, sort, groupBy } = readView(early, known.columns);
      this.early = null;
      this.change({ ...(filters && { filters }), ...(sort && { sort }), ...(groupBy !== undefined && { groupBy }) });
      this.setup.value = { ...this.setup.value, ...(Object.fromEntries(Object.entries({ widths, hidden, order, pins, density }).filter(([, value]) => value !== undefined)) as Partial<Setup>) };
    }
    this.known = known;
    // As text, because `columns` can be a new array on every run.
    this.met.value = known.columns.map((c) => `${c.id} ${c.pin} ${c.initiallyHidden}`).join() + JSON.stringify(known.sorting?.sort);
    this.renameColumns();
  }
  /** Not public: called once the table is on the page. */
  tellSort(): void {
    if (this.wantedSort) this.known?.sorting?.onSort(this.wantedSort);
    this.wantedSort = null;
  }
  /** What was remembered can be from before a column got another id. */
  private renameColumns(): void {
    const { columns = [] } = this.known ?? {};
    if (!columns.some((c) => c.formerIds?.length)) return;
    const { filters, sort, groupBy } = this.visit.value;
    const { widths, hidden, pins, order } = this.setup.value;
    const rename = (id: string) => renameId(id, columns);
    const next = { filters: renameKeys(filters, columns), sort: sort.map((s) => ({ ...s, column: rename(s.column) })), groupBy: groupBy && rename(groupBy) };
    if (next.filters !== filters || next.groupBy !== groupBy || next.sort.some((s, i) => s.column !== sort[i].column)) this.change(next);
    const setup = { widths: renameKeys(widths, columns), hidden: renameKeys(hidden, columns), pins: renameKeys(pins, columns), order: order.map(rename) };
    if (setup.widths !== widths || setup.hidden !== hidden || setup.pins !== pins || setup.order.some((id, i) => id !== order[i])) this.setup.value = { ...this.setup.value, ...setup };
  }

  private arrange(change: Partial<Setup>): void {
    this.setup.value = { ...this.setup.value, ...change };
    if (this.storageKey) writeSetup(this.storageKey, this.setup.value);
  }
  /** Called once the table is in the browser. */
  loadSetup(): void {
    if (this.storageKey) this.setup.value = { ...this.setup.value, ...readSetup(this.storageKey) };
    this.renameColumns();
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
    if (this.early) this.early = { ...this.early, search: undefined, filters: undefined, sort: undefined, groupBy: undefined };
    this.wantedSort = null;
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
