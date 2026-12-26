import { compositionLocalOf } from "../../runtime/composition-local.ts";

/**
 * The words of a table for data, and of the tools that a design system puts around it. The framework has none of its own, because it
 * does not know the language.
 */
export interface DataTableLabels {
  loading: string;
  retry: string;
  search: string;
  /** Read aloud after searching or filtering, e.g. "12 rows". */
  results: (count: number) => string;
  /** Instead of the rows when nothing matches. */
  noMatches: string;
  /** The button that shows the filters, e.g. "Filters". */
  filters: string;
  clearFilters: string;
  minimum: string;
  maximum: string;
  any: string;
  yes: string;
  no: string;
  /** The menu for columns and density, e.g. "View". */
  view: string;
  columns: string;
  density: string;
  comfortable: string;
  compact: string;
  /** e.g. "Download CSV". */
  export: string;
  /** Sorting on cards, where there are no headers to press. */
  sortBy: string;
  ascending: (column: string) => string;
  descending: (column: string) => string;
  selectRow: (row: string) => string;
  /** All rows on this page. */
  selectPage: string;
  /** All rows that match, also on other pages. */
  selectAll: (count: number) => string;
  selected: (count: number) => string;
  clearSelection: string;
  copy: string;
  copied: string;
  details: (row: string) => string;
  resize: (column: string) => string;
  /** The menu in the head of a column, e.g. "Options of Price". This and all below are only needed where columns have one. */
  columnMenu?: (column: string) => string;
  /** To the side where reading begins, e.g. "Move left", and in Arabic "Move right". */
  moveToStart?: string;
  moveToEnd?: string;
  /** Read aloud, e.g. "Price is now column 2 of 5". */
  columnMoved?: (column: string, position: number, count: number) => string;
  /** Keeps the column in view, e.g. "Pin left". */
  pinToStart?: string;
  pinToEnd?: string;
  unpin?: string;
  hideColumn?: string;
  /** For columns that are `groupable`. */
  groupBy?: string;
  ungroup?: string;
  /** After the value of a group. "(12)" without it. */
  groupCount?: (count: number) => string;
}

/**
 * Words for every table for data below it, so they are given once per language:
 *
 *   CompositionLocalProvider([LocalDataTableLabels.provides({ search: stringResource("search"), ... })], content);
 */
export const LocalDataTableLabels = compositionLocalOf<Partial<DataTableLabels>>(() => ({}));

/**
 * Words given to one table go before those of the app, and those before `others`. Missing words are reported while developing, for the
 * parts that are used.
 */
export const rememberDataTableLabels = (
  component: string, own: Partial<DataTableLabels> | undefined, needed: readonly (keyof DataTableLabels)[], others?: Partial<DataTableLabels>,
): DataTableLabels => {
  const labels = { ...others, ...LocalDataTableLabels.current, ...own };
  const missing = needed.filter((name) => labels[name] === undefined);
  if (missing.length && import.meta.env.DEV) {
    throw new Error(`${component} needs the labels ${missing.join(", ")}. Pass them in labels, or for the whole app through LocalDataTableLabels.`);
  }
  return labels as DataTableLabels;
};
