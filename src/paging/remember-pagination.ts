import { SideEffect } from "../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { LocalRouter } from "../router/router.ts";

export interface SortOrder {
  /** Your own name for the column, as the server knows it. */
  column: string;
  descending: boolean;
}

export interface PaginationOptions {
  /** Defaults to 20. */
  defaultPageSize?: number;
  /** Sizes to choose from. Others in the address are ignored, so nobody can ask for a million rows. */
  pageSizes?: readonly number[];
  defaultSort?: SortOrder | null;
  /** Columns that may be sorted. Others in the address are ignored. */
  sortColumns?: readonly string[];
  /** Goes before the names in the address, for a second table on the same page: "sold" gives ?sold-page=2. */
  prefix?: string;
}

/** Everything here can be spread into Pagination, or into the `pagination` of a Table. */
export interface PaginationState {
  page: number;
  pageSize: number;
  sort: SortOrder | null;
  pageSizes?: readonly number[];
  hrefFor: (page: number) => string;
  onPageChange: (page: number) => void;
  /** Keeps the first row that was visible on the page. */
  onPageSizeChange: (pageSize: number) => void;
  /** Goes back to the first page. */
  onSortChange: (sort: SortOrder | null) => void;
}

const parseSort = (text: string | null, columns?: readonly string[]): SortOrder | null => {
  const descending = Boolean(text?.startsWith("-"));
  const column = descending ? text!.slice(1) : text;
  return column && (!columns || columns.includes(column)) ? { column, descending } : null;
};
const sortText = (sort: SortOrder | null | undefined): string | null => (sort ? `${sort.descending ? "-" : ""}${sort.column}` : null);

/**
 * Keeps page, page size, and sorting in the address: they survive a reload, can be shared, and the back button works.
 * Values that are the default are left out. The exported HTML always shows the defaults, because it knows no address.
 *
 *   const pagination = rememberPagination({ pageSizes: [20, 50] });
 *   LaunchedEffect(pagination.page, pagination.pageSize, () => vm.load(pagination.page, pagination.pageSize));
 *   Table({ ..., pagination: { ...pagination, totalItems, labels } });
 */
export const rememberPagination = (options: PaginationOptions = {}): PaginationState => {
  const { defaultPageSize = 20, pageSizes, defaultSort = null, sortColumns, prefix } = options;
  const router = LocalRouter.current;
  const names = remember(prefix, () => {
    const nameOf = (name: string) => (prefix ? `${prefix}-${name}` : name);
    return { page: nameOf("page"), size: nameOf("size"), sort: nameOf("sort") };
  });

  const wantedPage = Number(router.query(names.page) ?? 1);
  const page = Number.isSafeInteger(wantedPage) && wantedPage > 0 ? wantedPage : 1;
  const wantedSize = Number(router.query(names.size));
  const pageSize = pageSizes?.includes(wantedSize) ? wantedSize : defaultPageSize;
  const sort = parseSort(router.query(names.sort), sortColumns) ?? defaultSort;

  // Links have to keep other values of the address, such as a filter. Those can only be read once the page runs.
  const search = remember(() => mutableStateOf(""));
  SideEffect(() => { search.value = location.search; });
  const { path } = router.match;
  const latest = rememberUpdatedState({ page, pageSize, defaultPageSize, defaultSort, path });
  const others = search.value;

  const actions = remember(router, names, () => {
    const hrefWith = (from: string, changes: Record<string, string | null>): string => {
      const query = new URLSearchParams(from);
      for (const [name, value] of Object.entries(changes)) {
        if (value === null) query.delete(name);
        else query.set(name, value);
      }
      const text = query.toString();
      return latest.value.path + (text && `?${text}`);
    };
    const pageText = (page: number) => (page > 1 ? String(page) : null);
    const go = (changes: Record<string, string | null>) => router.navigate(router.href(hrefWith(location.search, changes)));
    return {
      hrefWith,
      pageText,
      onPageChange: (page: number) => go({ [names.page]: pageText(page) }),
      onPageSizeChange: (size: number) => {
        const now = latest.value;
        go({
          [names.size]: size === now.defaultPageSize ? null : String(size),
          [names.page]: pageText(Math.floor(((now.page - 1) * now.pageSize) / size) + 1),
        });
      },
      onSortChange: (next: SortOrder | null) => {
        const text = sortText(next);
        go({ [names.sort]: text === sortText(latest.value.defaultSort) ? null : text, [names.page]: null });
      },
    };
  });
  // A new function when the address changes, so the links are written again.
  const hrefFor = remember(actions, others, path, () => (to: number) => actions.hrefWith(others, { [names.page]: actions.pageText(to) }));

  return {
    page, pageSize, sort, pageSizes, hrefFor,
    onPageChange: actions.onPageChange, onPageSizeChange: actions.onPageSizeChange, onSortChange: actions.onSortChange,
  };
};
