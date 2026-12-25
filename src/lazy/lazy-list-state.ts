import { structuralEqualityPolicy } from "../runtime/state-policy.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { rememberSaveable } from "../saveable/remember-saveable.ts";
import { ADOPT, type Saver } from "../saveable/saver.ts";
import { LazyLayout, type LazyListener, type LazyReport, type SavedPosition } from "./lazy-layout.ts";
import type { LazyListLayoutInfo } from "./types.ts";

/**
 * Position of one lazy list. The values are state. The offset and `layoutInfo` change on every scroll event, so read
 * them in derivedStateOf() rather than directly in a large composable.
 */
export class LazyListState {
  private readonly index;
  private readonly offset;
  private readonly info = mutableStateOf<LazyListLayoutInfo>({ visibleItemsInfo: [], viewportSize: 0, totalItemsCount: 0 }, structuralEqualityPolicy());
  private readonly moving = mutableStateOf(false);
  private readonly forward = mutableStateOf(false);
  private readonly backward = mutableStateOf(false);
  /** Used by the list this belongs to. */
  readonly layout: LazyLayout;

  constructor(initialIndex = 0, initialOffset = 0) {
    this.index = mutableStateOf(initialIndex);
    this.offset = mutableStateOf(initialOffset);
    const listener: LazyListener = {
      report: (report) => this.accept(report),
      setMoving: (isMoving) => { this.moving.value = isMoving; },
    };
    this.layout = new LazyLayout(listener);
    if (initialIndex || initialOffset) this.layout.scrollTo(initialIndex, initialOffset);
  }

  /** The item at the start of the visible part. With reverseLayout that is the lowest one. */
  get firstVisibleItemIndex(): number { return this.index.value; }
  /** How many px of that item have been scrolled away. */
  get firstVisibleItemScrollOffset(): number { return this.offset.value; }
  get layoutInfo(): LazyListLayoutInfo { return this.info.value; }
  get isScrollInProgress(): boolean { return this.moving.value; }
  get canScrollForward(): boolean { return this.forward.value; }
  get canScrollBackward(): boolean { return this.backward.value; }

  /** Jump, without animation. Before the list is on the page, this sets where it starts. */
  scrollToItem(index: number, scrollOffset = 0): void { this.layout.scrollTo(index, scrollOffset); }
  scrollBy(delta: number): void { this.layout.scrollBy(delta); }
  /** Resolves when it is there, or when the user scrolled somewhere else. Jumps when reduced motion is on. */
  animateScrollToItem(index: number, scrollOffset = 0): Promise<void> { return this.layout.animateTo(index, scrollOffset); }

  private accept(report: LazyReport): void {
    this.index.value = report.index;
    this.offset.value = report.offset;
    this.info.value = report.info;
    this.forward.value = report.canScrollForward;
    this.backward.value = report.canScrollBackward;
  }

  save(): SavedPosition | null { return this.layout.save(); }
  load(saved: SavedPosition): this {
    this.saved = saved;
    this.layout.restore(saved);
    return this;
  }
  private saved: SavedPosition | null = null;
  [ADOPT](restored: LazyListState): void {
    if (restored.saved) this.load(restored.saved);
  }
}

const saver: Saver<LazyListState, SavedPosition> = {
  save: (state) => state.save() ?? undefined,
  restore: (saved) => new LazyListState().load(saved),
};

/** The position comes back with the back button and after a reload. */
export const rememberLazyListState = (initialFirstVisibleItemIndex = 0, initialFirstVisibleItemScrollOffset = 0): LazyListState =>
  rememberSaveable(() => new LazyListState(initialFirstVisibleItemIndex, initialFirstVisibleItemScrollOffset), { saver });

/** Grids count in items too, not in lines. */
export type LazyGridState = LazyListState;
export const rememberLazyGridState = (initialFirstVisibleItemIndex = 0, initialFirstVisibleItemScrollOffset = 0): LazyGridState =>
  rememberSaveable(() => new LazyListState(initialFirstVisibleItemIndex, initialFirstVisibleItemScrollOffset), { saver });
