import {
  rememberLazyListState, DisposableEffect, remember, rememberSaveableStateHolder, Alignment, Arrangement, Modifier, Element, Column, Grid,
  Announcement, visuallyHidden, rememberDelayedVisible, onReached, type LazyListState, type Content, type Size, type UiState,
  type WithModifier, type GridProps, type ItemKey, type Pager,
} from "../../framework.ts";
import { collectItems, lazyAttachment, flowPlacer, LazyRows, type LazyConfig, type LazyLayout } from "../../building-blocks/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Colors, Spacing, Typography } from "../theme/theme.ts";
import { Button } from "../button/button.ts";
import { CircularProgressIndicator } from "../feedback/progress.ts";
import { rememberLabels, type LoadingLabels } from "../loading/loading-labels.ts";
import { UiStateContent } from "../loading/ui-state-content.ts";
import { Text } from "../text/text.ts";

export interface InfiniteListLabels extends LoadingLabels {
  loadMore: string;
  /** Shown below the last item, once there is nothing more. */
  end?: string;
  /** Read aloud when a next page has arrived, e.g. "10 more posts". */
  loadedMore?: (count: number) => string;
}

/** `more` is the button for the next page, `footer` the place it is in, and `end` the text after the last item. */
export interface InfiniteListLook extends Pick<Look<never, "list" | "footer" | "more" | "end">, "parts"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { infiniteList: InfiniteListLook }
}

export interface InfiniteListProps<T> extends WithModifier, InfiniteListLook, Pick<GridProps, "columns" | "minColumnWidth"> {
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
export const InfiniteList = <T>(props: InfiniteListProps<T>, itemContent: (item: T) => void): void => {
  const p: InfiniteListProps<T> = { ...props, ...lookFor("infiniteList", props) };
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
      .css(isLazy ? { "overflow-anchor": "none" } : {}).overrideWith(p.parts?.list),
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
      Text(labels.end, { as: "p", style: Typography.bodySmall, color: Colors.muted, textAlign: "center", modifier: Modifier.padding(Spacing.large).overrideWith(p.parts?.end) });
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
    modifier: Modifier.fillMaxWidth().padding({ vertical: Spacing.large }).overrideWith(p.parts?.footer), horizontalAlignment: Alignment.CenterHorizontally,
    verticalArrangement: Arrangement.spacedBy(12),
  }, () => {
    if (appendState.status === "error") {
      if (p.failed) return p.failed(appendState.error, () => load(pager.retry), true);
      Text(labels.failed, { as: "p", color: Colors.error });
    }
    if (isLoading) {
      if (p.loadingMore) p.loadingMore();
      else CircularProgressIndicator({ label: labels.loading, size: 28 });
    }
    const isFailed = appendState.status === "error";
    // Out of sight while loading, but still there: a button that is taken away takes the focus with it.
    Button({
      variant: "outlined", onClick: () => load(isFailed ? pager.retry : pager.loadMore),
      modifier: isLoading ? visuallyHidden.css({ "min-height": "0" }).attr("aria-disabled", "true") : p.parts?.more,
    }, () => Text(isFailed ? labels.retry : labels.loadMore));
  });
};
