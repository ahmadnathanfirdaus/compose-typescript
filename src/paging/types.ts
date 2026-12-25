/** One page by cursor, for endless lists. */
export interface CursorPage<T> {
  items: T[];
  /** Pass this to get the next page; null at the end. */
  nextCursor: string | null;
  /** Everything there is, also on other pages, when the server knows. */
  totalItems?: number;
}
/** One page by number, for tables. */
export interface NumberedPage<T> {
  items: T[];
  /** Starts at 1. */
  page: number;
  pageSize: number;
  totalItems: number;
}
export type PagingSource<T> = (cursor: string | null, signal: AbortSignal) => Promise<CursorPage<T>>;
export type NumberedSource<T> = (page: number, pageSize: number, signal: AbortSignal) => Promise<NumberedPage<T>>;

/** What one kind of request of a Pager is doing. */
export type LoadState =
  | { readonly status: "idle" }
  | { readonly status: "loading" }
  | { readonly status: "error"; readonly error: unknown };
