/** The words around page numbers. The framework has none of its own, because it does not know the language. */
export interface PaginationLabels {
  /** Name of the whole control, e.g. "Pages of the listing table". */
  navigation: string;
  first: string;
  previous: string;
  next: string;
  last: string;
  /** For screen readers, e.g. "Page 3". */
  page: (page: number) => string;
  /** On phones, instead of the numbers, e.g. "Page 3 of 12". */
  position: (page: number, pageCount: number) => string;
  /** Next to the choice of page sizes, e.g. "Rows per page". Needed together with `pageSizes`. */
  pageSize?: string;
  /** e.g. "21–40 of 213". Left out without it. */
  range?: (from: number, to: number, totalItems: number) => string;
}
