import type { Content } from "../runtime/composer.ts";

export type LazyItemKey = string | number;
/** How many columns an item takes. */
export type LazySpan = number | "full";

export interface LazyItemOptions {
  /** Keeps the state and the place of an item when the list changes. Unique within the list; its position by default. */
  key?: LazyItemKey;
  /** Items with the same type use each other's elements again while scrolling. Without one, every item gets new elements. */
  contentType?: LazyItemKey;
}
export interface LazyItemsOptions<T> {
  key?: (item: T, index: number) => LazyItemKey;
  contentType?: (item: T, index: number) => LazyItemKey | undefined;
}
export interface LazyGridItemOptions extends LazyItemOptions {
  span?: LazySpan;
}
export interface LazyGridItemsOptions<T> extends LazyItemsOptions<T> {
  span?: (item: T, index: number) => LazySpan;
}

/**
 * What a lazy list accepts in its content. This block only describes the list. The content of the items is composed
 * later, and only for those near the screen.
 */
export interface LazyScope<ItemOptions, ItemsOptions extends { [K in keyof LazyItemsOptions<any>]?: unknown }> {
  item(content: Content): void;
  item(options: ItemOptions, content: Content): void;
  /** Many items: one for each value, or for each number below `count`. */
  items<T>(items: readonly T[], content: (item: T) => void): void;
  items<T>(items: readonly T[], options: ItemsOptions & LazyItemsOptions<T>, content: (item: T) => void): void;
  items(count: number, content: (index: number) => void): void;
  items(count: number, options: ItemsOptions & LazyItemsOptions<number>, content: (index: number) => void): void;
  /** Rows run again when their position changes, so use items() when the position is not shown. */
  itemsIndexed<T>(items: readonly T[], content: (index: number, item: T) => void): void;
  itemsIndexed<T>(items: readonly T[], options: ItemsOptions & LazyItemsOptions<T>, content: (index: number, item: T) => void): void;
}
export interface LazyListScope extends LazyScope<LazyItemOptions, LazyItemsOptions<any>> {
  /** Stays at the top while its items scroll by, until the next header covers it. Give it a background. */
  stickyHeader(content: Content): void;
  stickyHeader(options: LazyItemOptions, content: Content): void;
}
export interface LazyGridScope extends LazyScope<LazyGridItemOptions, LazyGridItemsOptions<any>> {}

export interface LazyListItemInfo {
  index: number;
  key: LazyItemKey;
  /** px from the start of the visible part. Negative when the item starts before it. */
  offset: number;
  size: number;
}
export interface LazyListLayoutInfo {
  visibleItemsInfo: LazyListItemInfo[];
  /** px between the start and the end of the visible part. */
  viewportSize: number;
  totalItemsCount: number;
}
