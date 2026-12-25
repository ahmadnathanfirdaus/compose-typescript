import type { Content } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import type { UiState } from "../../viewmodel/ui-state.ts";
import { Element, type WithModifier } from "../element.ts";
import { Announcement } from "./announcement.ts";
import { rememberDelayedVisible, type DelayedVisibleOptions } from "./delayed-visible.ts";
import { rememberLabels, type LoadingLabels } from "./loading-labels.ts";
import { EmptyNotice, FailedNotice, LoadingNotice } from "./notices.ts";
import { RefreshLine } from "./refresh-line.ts";

export interface UiStateContentProps<T> extends WithModifier, DelayedVisibleOptions {
  state: UiState<T>;
  /** Usually skeletons in the shape of the content. A spinner by default. */
  loading?: Content;
  /** Shown instead of the content when `isEmpty` says so. The text `labels.empty` by default. */
  empty?: Content;
  /** null, undefined, and empty lists are empty by default. */
  isEmpty?: (data: T) => boolean;
  /** Also shown above old data after a failed refresh, where `hasContent` is true. */
  failed?: (error: unknown, retry: (() => void) | undefined, hasContent: boolean) => void;
  onRetry?: () => void;
  /** Needed for the parts you do not replace, unless LocalLoadingLabels has them. */
  labels?: Partial<LoadingLabels>;
}

const nothingInside = (data: unknown): boolean => data == null || (Array.isArray(data) && data.length === 0);

/**
 * Picks loading, failed, empty, or the content from one UiState.
 *
 * Until the loading part appears, what was there before stays, so a quick answer never makes the page blink.
 */
export const UiStateContent = <T>(p: UiStateContentProps<T>, content: (data: T) => void): void => {
  const { state } = p;
  const labels = rememberLabels<LoadingLabels>("UiStateContent", p.labels, ["loading", "failed", "retry"]);
  const isLoading = rememberDelayedVisible(state.status === "loading", p).value;
  const last = remember(() => ({ settled: null as UiState<T> | null, wasLoading: false }));
  if (state.status !== "loading") last.settled = state;
  // An answer that came at once needs no words.
  if (isLoading) last.wasLoading = true;
  const shown = isLoading ? null : last.settled;
  const isEmpty = shown?.status === "success" && (p.isEmpty ?? nothingInside)(shown.data);
  const isBusy = state.status === "loading" || (state.status === "success" && Boolean(state.isRefreshing));

  const announced = isLoading ? labels.loading
    : shown?.status === "error" || (shown?.status === "success" && shown.refreshError !== undefined) ? labels.failed
    : isEmpty ? labels.empty : shown && last.wasLoading ? labels.loaded : "";

  Element("div", { modifier: Modifier.fillMaxWidth().position("relative").then(p.modifier), attrs: { "aria-busy": isBusy ? "true" : null } }, () => {
    Announcement(announced ?? "");
    if (isLoading) return p.loading ? p.loading() : LoadingNotice(labels.loading);
    if (!shown || shown.status === "loading") return;
    if (shown.status === "error") {
      const retry = p.onRetry ?? shown.retry;
      if (p.failed) p.failed(shown.error, retry, false);
      else FailedNotice({ text: labels.failed, retryLabel: labels.retry, onRetry: retry });
      return;
    }
    RefreshLine(Boolean(shown.isRefreshing), labels.loading);
    if (shown.refreshError !== undefined) {
      if (p.failed) p.failed(shown.refreshError, p.onRetry, true);
      else FailedNotice({ text: labels.failed, retryLabel: labels.retry, onRetry: p.onRetry, compact: true });
    }
    if (!isEmpty) content(shown.data);
    else if (p.empty) p.empty();
    else if (labels.empty) EmptyNotice(labels.empty);
  });
};
