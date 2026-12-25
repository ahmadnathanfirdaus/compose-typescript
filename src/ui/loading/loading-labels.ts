import { compositionLocalOf } from "../../runtime/composition-local.ts";

/** Words used while loading. The framework has none of its own, because it does not know the language. */
export interface LoadingLabels {
  loading: string;
  /** Read aloud once the content is there, e.g. "Loaded". Silent without it. */
  loaded?: string;
  empty?: string;
  failed: string;
  retry: string;
}

/**
 * Words for every UiStateContent, InfiniteList, and Table below it, so they are given once per language:
 *
 *   CompositionLocalProvider([LocalLoadingLabels.provides({ loading: stringResource("loading"), ... })], content);
 */
export const LocalLoadingLabels = compositionLocalOf<Partial<LoadingLabels>>(() => ({}));

/** Words given to one component go before those of the app. Missing ones are reported while developing, not on the first failure. */
export const rememberLabels = <T extends object>(component: string, own: Partial<T> | undefined, required: (keyof T & string)[]): T => {
  const labels = { ...LocalLoadingLabels.current, ...own } as T;
  const missing = required.filter((name) => labels[name] === undefined);
  if (missing.length && import.meta.env.DEV) {
    throw new Error(`${component} needs the labels ${missing.join(", ")}. Pass them in labels, or for the whole app through LocalLoadingLabels.`);
  }
  return labels;
};
