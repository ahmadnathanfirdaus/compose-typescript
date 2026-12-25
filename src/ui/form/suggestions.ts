import { LaunchedEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";

export interface Suggestions<T> {
  options: readonly T[];
  isLoading: boolean;
  /** Set when the last request failed. Suggestions are a shortcut, so often nothing has to be shown. */
  error: unknown;
}
export interface SuggestionOptions<T> {
  /** Runs once the person stops typing. Pass the signal on to fetch(). */
  load: (query: string, signal: AbortSignal) => Promise<readonly T[]>;
  delayMillis?: number;
  /** Shorter texts are not sent. */
  minLength?: number;
}

/**
 * Suggestions from a server for the text someone is typing. The older ones stay until the new answer is in, so the list
 * does not flicker, and answers that come too late are dropped.
 */
export const rememberSuggestions = <T>(query: string, options: SuggestionOptions<T>): Suggestions<T> => {
  const state = remember(() => mutableStateOf<Suggestions<T>>({ options: [], isLoading: false, error: null }));
  const latest = rememberUpdatedState(options);
  const text = query.trim();
  LaunchedEffect(text, async ({ signal }) => {
    const { load, delayMillis = 200, minLength = 1 } = latest.value;
    if (text.length < minLength) {
      state.value = { options: [], isLoading: false, error: null };
      return;
    }
    state.value = { ...state.value, isLoading: true };
    await new Promise((done) => setTimeout(done, delayMillis));
    if (signal.aborted) return;
    try {
      const found = await load(text, signal);
      if (!signal.aborted) state.value = { options: found, isLoading: false, error: null };
    } catch (error) {
      if (!signal.aborted) state.value = { options: [], isLoading: false, error };
    }
  });
  return state.value;
};
