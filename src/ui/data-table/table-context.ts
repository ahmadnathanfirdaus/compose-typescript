import type { LazyItemKey, ModifierChain, SortOrder } from "../../framework.ts";
import type { LazyLayout } from "../../building-blocks/index.ts";
import type { DataTableLabels } from "./data-table-labels.ts";
import type { DataTableState } from "./data-table-state.ts";
import type { FadingGroups } from "./fading-groups.ts";
import type { TableEntry } from "./row-groups.ts";
import type { DataColumn, DataTableProps, DataTableQuery, DataTableSelection } from "./types.ts";

export const SELECT = "\u0000select";
export const DETAILS = "\u0000details";

/** What the parts of one table share. A new one is made when rows, columns, or the order change. */
export interface TableContext<T> {
  /** `columns` are in the order that people gave them. */
  p: DataTableProps<T>;
  state: DataTableState;
  labels: DataTableLabels;
  locale: string;
  layout: LazyLayout;
  fading: FadingGroups;
  /** Everything that matches, on all pages. Only this page when a server does the paging. */
  matching: readonly T[];
  /** This page. */
  rows: readonly T[];
  keys: readonly LazyItemKey[];
  /** Rows before this page. */
  before: number;
  totalItems: number;
  isServer: boolean;
  isGrid: boolean;
  sort: readonly SortOrder[];
  onSort: (sort: readonly SortOrder[]) => void;
  /** Rows and the heads of groups, or null for rows without groups. */
  entries: readonly TableEntry<T>[] | null;
  tools: readonly string[];
  /** The column that names the rows. It stays the same one wherever people put it. */
  titleId: string | undefined;
  nameOf: (row: T) => string;
  /** `contentPadding`, for every cell. */
  padding: ModifierChain | undefined;
}

export const isHidden = <T>(state: DataTableState, column: DataColumn<T>): boolean => state.hidden[column.id] ?? column.initiallyHidden ?? false;
export const visibleColumns = <T>({ p, state }: TableContext<T>): DataColumn<T>[] => p.columns.filter((c) => !isHidden(state, c));
export const queryOf = <T>({ state, sort }: TableContext<T>): DataTableQuery => ({ search: state.search, filters: state.filters, sort });

export const selectionOf = <T>(c: TableContext<T>): DataTableSelection<T> => {
  const { keys, isAll } = c.state.selection;
  const rows = c.p.rows.filter((row) => isAll || keys.has(c.p.rowKey(row)));
  return { keys: isAll ? rows.map(c.p.rowKey) : [...keys], rows, isAll, clear: () => c.state.clearSelection() };
};
