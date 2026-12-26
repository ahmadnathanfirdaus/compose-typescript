import { compositionLocalOf } from "../../runtime/composition-local.ts";

/** Words of SearchableSelect and MultiSelect. The ones that nobody gives are in English. */
export interface SelectLabels {
  /** Names the search field, and shows in it while it is empty. */
  search: string;
  clear: string;
  /** Closes the sheet on phones. */
  close: string;
  /** The same for several choices. */
  done: string;
  loading: string;
  empty: string;
  failed: string;
  retry: string;
  /** Read aloud while typing. `hasMore` is true when the end of the list is not known yet. */
  results: (count: number, hasMore: boolean) => string;
  chosen: (count: number) => string;
  remove: (label: string) => string;
  /** Read aloud after Backspace. */
  removed: (label: string) => string;
  chooseAll: (count: number) => string;
  /** Shown once no more can be chosen. */
  limit: (max: number) => string;
}

const ENGLISH: SelectLabels = {
  search: "Search", clear: "Clear", close: "Close", done: "Done", loading: "Loading", empty: "Nothing found", failed: "This could not be loaded", retry: "Try again",
  results: (count, hasMore) => `${count}${hasMore ? " or more" : ""} ${count === 1 && !hasMore ? "result" : "results"}`,
  chosen: (count) => `${count} chosen`, remove: (label) => `Remove ${label}`, removed: (label) => `${label} removed`,
  chooseAll: (count) => `Choose all ${count}`, limit: (max) => `You can choose up to ${max}`,
};

/**
 * Words for every SearchableSelect and MultiSelect below it, so they are given once per language:
 *
 *   CompositionLocalProvider([LocalSelectLabels.provides({ search: stringResource("search"), ... })], content);
 */
export const LocalSelectLabels = compositionLocalOf<Partial<SelectLabels>>(() => ({}));

export const selectLabels = (own: Partial<SelectLabels> | undefined): SelectLabels => ({ ...ENGLISH, ...LocalSelectLabels.current, ...own });
