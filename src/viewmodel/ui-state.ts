/** State of a screen that loads data. Check `status` to narrow the type. */
export type UiState<T> =
  | { readonly status: "loading" }
  | {
    readonly status: "success";
    readonly data: T;
    /** A newer version is on its way; `data` stays on the page until then. */
    readonly isRefreshing?: boolean;
    /** The last refresh failed, so `data` may be out of date. */
    readonly refreshError?: unknown;
  }
  | {
    readonly status: "error";
    readonly error: unknown;
    /** Tries again. UiStateContent puts it on its button, unless it gets an onRetry of its own. */
    readonly retry?: () => void;
  };

export const UiState = {
  loading: { status: "loading" } as const,
  success: <T>(data: T): UiState<T> => ({ status: "success", data }),
  error: (error: unknown, retry?: () => void): UiState<never> => ({ status: "error", error, ...(retry && { retry }) }),
  /** For the start of a request: keeps data that is already there. */
  refreshing: <T>(before: UiState<T>): UiState<T> =>
    before.status === "success" ? { status: "success", data: before.data, isRefreshing: true } : UiState.loading,
  /** For a request that failed: keeps data that is already there, and notes the error next to it. */
  failed: <T>(before: UiState<T>, error: unknown, retry?: () => void): UiState<T> =>
    before.status === "success" ? { status: "success", data: before.data, refreshError: error } : UiState.error(error, retry),
};
