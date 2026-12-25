import { collectItems } from "../lazy/lazy-items.ts";
import type { LazyConfig, LazyLayout } from "../lazy/lazy-layout.ts";
import { lazyAttachment } from "../lazy/lazy-list.ts";
import { rememberLazyListState, type LazyListState } from "../lazy/lazy-list-state.ts";
import { flowPlacer } from "../lazy/lazy-placer.ts";
import { LazyRows } from "../lazy/lazy-rows.ts";
import type { Content } from "../runtime/composer.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { rememberSaveableStateHolder } from "../saveable/state-holder.ts";
import { Alignment, Arrangement } from "../style/arrangement.ts";
import { Modifier, type Size } from "../style/modifier.ts";
import { Colors, Typography } from "../style/theme.ts";
import type { UiState } from "../viewmodel/ui-state.ts";
import { Button } from "../ui/button/button.ts";
import { Element, type WithModifier } from "../ui/element.ts";
import { CircularProgressIndicator } from "../ui/feedback/progress.ts";
import { Column } from "../ui/layout/flex.ts";
import { Grid, type GridProps } from "../ui/layout/grid.ts";
import { Announcement, visuallyHidden } from "../ui/loading/announcement.ts";
import { rememberDelayedVisible } from "../ui/loading/delayed-visible.ts";
import { rememberLabels, type LoadingLabels } from "../ui/loading/loading-labels.ts";
import { UiStateContent } from "../ui/loading/ui-state-content.ts";
import { Text } from "../ui/text/text.ts";
import type { ItemKey, Pager } from "./pager.ts";
import { onReached } from "./reached.ts";

export interface InfiniteListLabels extends LoadingLabels {
  loadMore: string;
  /** Shown below the last item, once there is nothing more. */
  end?: string;
  /** Read aloud when a next page has arrived, e.g. "10 more posts". */
  loadedMore?: (count: number) => string;
}

export interface InfiniteListProps<T> extends WithModifier, Pick<GridProps, "columns" | "minColumnWidth"> {
  pager: Pager<T>;
  /** Defaults to the key of the pager. */
  itemKey?: (item: T) => ItemKey;
  /** Name of the list for screen readers. */
  label?: string;
  /** Space between items. */
  gap?: Size;
  /** Instead of the first page. Usually skeletons. */
  loading?: Content;
  /** Below the items while the next page loads. */
  loadingMore?: Content;
  empty?: Content;
  end?: Content;
  /** `hasContent` is true when old items are still there, above or below this part. */
  failed?: (error: unknown, retry: (() => void) | undefined, hasContent: boolean) => void;
  /** false only loads the next page with the button, e.g. when something below the list has to be reachable. */
  autoLoad?: boolean;
  /**
   * Long lists only keep the items near the screen on the page. false keeps all of them, e.g. for finding text with
   * Ctrl+F. The first 40 always stay.
   */
  lazy?: boolean;
  /** For reading and changing the position. */
  state?: LazyListState;
  /** Usual height of an item in px. Without it, the first items on the page decide. */
  estimatedItemSize?: number;
  /** Words from LocalLoadingLabels are used too; `loadMore` has to come from here. */
  labels: Partial<InfiniteListLabels> & Pick<InfiniteListLabels, "loadMore">;
}

/** Short lists stay complete, and are left to the browser. */
const LAZY_FROM = 40;
/** From the end of the list, for a list that is shorter than the prefetch distance. */
const END_MARGIN = 200;

const uiStateOf = <T>(pager: Pager<T>): UiState<readonly T[]> => {
  const { refreshState } = pager;
  if (!pager.hasLoaded) return refreshState.status === "error" ? { ...refreshState, retry: pager.retry } : { status: "loading" };
  return {
    status: "success", data: pager.items, isRefreshing: refreshState.status === "loading",
    ...(refreshState.status === "error" && { refreshError: refreshState.error }),
  };
};

/**
 * Everything around a Pager: loading, empty, failed, the items, and the next pages. Those load while scrolling. The
 * button below the list does the same, for the keyboard and for browsers where scrolling does not trigger it.
 *
 *   InfiniteList({ pager: vm.posts, labels: { loadMore: stringResource("load_more") } }, (post) => PostCard(post));
 */
export const InfiniteList = <T>(p: InfiniteListProps<T>, itemContent: (item: T) => void): void => {
  const { pager } = p;
  UiStateContent({
    state: uiStateOf(pager), isEmpty: () => pager.isEmpty, onRetry: pager.retry,
    loading: p.loading, empty: p.empty, failed: p.failed, labels: p.labels, modifier: p.modifier,
  }, (items) => Items(p, items, itemContent));
};

const Items = <T>(p: InfiniteListProps<T>, items: readonly T[], itemContent: (item: T) => void): void => {
  const { pager, itemKey = pager.itemKey, autoLoad = true, lazy = true } = p;
  const own = rememberLazyListState();
  const { layout } = p.state ?? own;
  const holder = rememberSaveableStateHolder();
  const isLazy = lazy && items.length > LAZY_FROM;
  // -1 is how ARIA says "more than this, but nobody knows how many".
  const setSize = pager.totalItems ?? (pager.hasMore ? -1 : isLazy ? items.length : null);
  const prefetchAt = autoLoad && pager.hasMore ? Math.max(0, items.length - 1 - pager.prefetchDistance) : -1;
  const all = remember(items, itemKey, itemContent, () => collectItems((scope) => scope.items(items, { key: itemKey }, itemContent)));
  const config: LazyConfig = {
    items: all, axis: "vertical", isBoxed: false, placer: flowPlacer, estimate: p.estimatedItemSize,
    initialCount: LAZY_FROM, minimum: LAZY_FROM, keepAll: !lazy, isQuietWhenShort: true,
  };

  Grid({
    // Safari drops the list role from lists without markers.
    as: "ul", modifier: Modifier.attr("role", "list").semantics({ label: p.label }).attach(lazyAttachment(layout))
      .css(isLazy ? { "overflow-anchor": "none" } : {}),
    columns: p.columns, minColumnWidth: p.minColumnWidth, gap: p.gap,
  }, () => LazyRows({
    layout, config, holder, setSize,
    modifierAt: (place) => (place === prefetchAt ? onReached(items, 0, () => pager.onItemVisible(place)) : undefined),
  }));
  if (pager.hasLoaded) NextPage(p, items, layout);
};

const NextPage = <T>(p: InfiniteListProps<T>, items: readonly T[], list: LazyLayout): void => {
  const { pager, autoLoad = true } = p;
  const labels = rememberLabels<InfiniteListLabels>("InfiniteList", p.labels, ["loading", "failed", "retry", "loadMore"]);
  const { appendState } = pager;
  const isLoading = rememberDelayedVisible(appendState.status === "loading").value;
  const progress = remember(() => ({ from: -1, added: 0, times: 0, focusAt: -1 }));
  if (appendState.status === "loading") {
    if (progress.from < 0) progress.from = items.length;
  } else if (progress.from >= 0) {
    progress.added = appendState.status === "idle" ? items.length - progress.from : 0;
    progress.from = -1;
    progress.times++;
  }

  const result = appendState.status === "error" ? labels.failed : progress.added > 0 ? labels.loadedMore?.(progress.added) : "";
  Announcement(isLoading ? labels.loading : result ?? "", progress.times);
  // The button moves down with every page, so continue reading at the first new item.
  DisposableEffect(items.length, () => {
    const { focusAt } = progress;
    if (focusAt < 0 || items.length <= focusAt) return;
    progress.focusAt = -1;
    const item = list.elementAt(focusAt);
    item?.setAttribute("tabindex", "-1");
    item?.focus({ preventScroll: true });
  });

  if (!pager.hasMore) {
    if (p.end) p.end();
    else if (labels.end && items.length) {
      Text(labels.end, { as: "p", style: Typography.bodySmall, color: Colors.muted, textAlign: "center", modifier: Modifier.padding(16) });
    }
    return;
  }
  if (autoLoad && appendState.status === "idle" && pager.refreshState.status !== "loading") {
    Element("div", { modifier: onReached(items, END_MARGIN, pager.loadMore), attrs: { "aria-hidden": "true" } });
  }
  const load = (action: () => void) => {
    progress.focusAt = items.length;
    action();
  };
  Column({
    modifier: Modifier.fillMaxWidth().padding({ vertical: 16 }), horizontalAlignment: Alignment.CenterHorizontally,
    verticalArrangement: Arrangement.spacedBy(12),
  }, () => {
    if (appendState.status === "error") {
      if (p.failed) return p.failed(appendState.error, () => load(pager.retry), true);
      Text(labels.failed, { as: "p" });
    }
    if (isLoading) {
      if (p.loadingMore) p.loadingMore();
      else CircularProgressIndicator({ label: labels.loading, size: 28 });
    }
    const isFailed = appendState.status === "error";
    // Out of sight while loading, but still there: a button that is taken away takes the focus with it.
    Button({
      variant: "outlined", onClick: () => load(isFailed ? pager.retry : pager.loadMore),
      modifier: isLoading ? visuallyHidden.css({ "min-height": "0" }).attr("aria-disabled", "true") : Modifier,
    }, () => Text(isFailed ? labels.retry : labels.loadMore));
  });
};
