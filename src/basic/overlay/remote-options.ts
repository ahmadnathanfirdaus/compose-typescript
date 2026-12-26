import type { CursorPage } from "../../paging/types.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf, type State } from "../../runtime/state.ts";
import type { OptionSource } from "./option-source.ts";

export interface RemoteOptionsConfig<T> {
  /**
   * Runs when the list opens, with "", and once people stop typing. `cursor` is null for the first page. Return a page, or only
   * the options when there are no more. Pass the signal on to fetch().
   */
  load: (query: string, cursor: string | null, signal: AbortSignal) => Promise<CursorPage<T> | readonly T[]>;
  /** The pause while typing. Defaults to 250. */
  delayMillis?: number;
}
/** Spread it into a SearchableSelect or a MultiSelect. */
export type RemoteOptions<T> = Required<Pick<OptionSource<T>, "options" | "loading" | "failed" | "onQueryChange" | "onRetry">> & Pick<OptionSource<T>, "onLoadMore"> & { filter: "none" };

interface Loaded<T> {
  options: readonly T[];
  cursor: string | null;
  loading: boolean;
  failed: boolean;
}

class RemoteSource<T> {
  readonly state = mutableStateOf<Loaded<T>>({ options: [], cursor: null, loading: false, failed: false });
  private query = "";
  private request = new AbortController();

  constructor(private readonly config: State<RemoteOptionsConfig<T>>) {}

  readonly search = (query: string): void => {
    this.query = query;
    // People who open the list wait for it, and those who type go on typing.
    void this.run(null, query ? this.config.value.delayMillis ?? 250 : 0);
  };
  readonly more = (): void => {
    const { loading, cursor } = this.state.value;
    if (!loading && cursor !== null) void this.run(cursor, 0);
  };
  readonly retry = (): void => void this.run(this.state.value.cursor, 0);
  stop(): void {
    this.request.abort();
  }

  /** The older options stay until the new ones are in, so the list does not flicker. */
  private async run(cursor: string | null, delay: number): Promise<void> {
    this.request.abort();
    const { signal } = (this.request = new AbortController());
    const { state, query } = this;
    state.value = { ...state.value, cursor, loading: true, failed: false };
    if (delay) await new Promise((done) => setTimeout(done, delay));
    if (signal.aborted) return;
    try {
      const found = await this.config.value.load(query.trim(), cursor, signal);
      if (signal.aborted) return;
      const page: Pick<CursorPage<T>, "nextCursor"> & { items: readonly T[] } = "nextCursor" in found ? found : { items: found, nextCursor: null };
      state.value = { options: cursor === null ? page.items : [...state.value.options, ...page.items], cursor: page.nextCursor, loading: false, failed: false };
    } catch {
      // What was found for other words would be wrong now, while earlier pages of the same are not.
      if (!signal.aborted) state.value = { options: cursor === null ? [] : state.value.options, cursor, loading: false, failed: true };
    }
  }
}

/**
 * Options from a server, for a SearchableSelect or a MultiSelect. Nothing is loaded before the list opens, answers that come too
 * late are dropped, and more pages follow while people scroll:
 *
 *   const cities = rememberRemoteOptions({ load: (query, cursor, signal) => api.cities({ query, cursor, signal }) });
 *   SearchableSelect({ label: "City", value, onValueChange, ...cities });
 */
export const rememberRemoteOptions = <T>(config: RemoteOptionsConfig<T>): RemoteOptions<T> => {
  const latest = rememberUpdatedState(config);
  const source = remember(() => new RemoteSource<T>(latest));
  DisposableEffect(source, () => () => source.stop());
  const { options, cursor, loading, failed } = source.state.value;
  return { options, loading, failed, filter: "none", onQueryChange: source.search, onRetry: source.retry, onLoadMore: cursor !== null && !failed ? source.more : undefined };
};
