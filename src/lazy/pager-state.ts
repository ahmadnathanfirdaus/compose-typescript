import type { Attachment } from "../host/types.ts";
import { prefersReducedMotion } from "../animation/reduced-motion.ts";
import { flushSync } from "../runtime/composer.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { rememberSaveable } from "../saveable/remember-saveable.ts";
import { ADOPT, type Saver } from "../saveable/saver.ts";

/** Snapping can pause for a moment before it moves on, so this waits longer than an ordinary list does. */
const IDLE = 160;
/** Further than this, scrolling page by page takes too long to watch. */
const LONGEST_WAY = 3;

/** Page and rest for a position counted in pages: 2.7 is page 3, at -0.3. */
export const pageAt = (position: number, pageCount: number): { page: number; fraction: number } => {
  const page = Math.min(Math.max(0, pageCount - 1), Math.max(0, Math.round(position)));
  return { page, fraction: Math.min(0.5, Math.max(-0.5, position - page)) };
};

/** Which page of a pager is shown. The values are state; `currentPageOffsetFraction` changes on every scroll event. */
export class PagerState {
  private readonly count;
  private readonly page;
  private readonly fraction = mutableStateOf(0);
  private readonly settled;
  private readonly target = mutableStateOf<number | null>(null);
  private readonly moving = mutableStateOf(false);
  private readonly attached = mutableStateOf(false);
  private element: HTMLElement | null = null;
  private isVertical = false;
  private timer = 0;
  private waiting: (() => void)[] = [];

  constructor(initialPage = 0, pageCount = 0) {
    this.count = mutableStateOf(pageCount);
    this.page = mutableStateOf(initialPage);
    this.settled = mutableStateOf(initialPage);
  }

  get pageCount(): number { return this.count.value; }
  /** The page that takes up most of the screen. */
  get currentPage(): number { return Math.min(this.page.value, Math.max(0, this.count.value - 1)); }
  /** From -0.5 to 0.5: how far the current page is from its resting place. Positive on the way to the next page. */
  get currentPageOffsetFraction(): number { return this.fraction.value; }
  /** The last page that came to rest. Start videos and count views with this one. */
  get settledPage(): number { return Math.min(this.settled.value, Math.max(0, this.count.value - 1)); }
  /** Where an animation is going, otherwise the current page. */
  get targetPage(): number { return this.target.value ?? this.currentPage; }
  get isScrollInProgress(): boolean { return this.moving.value; }
  get canScrollForward(): boolean { return this.currentPage < this.count.value - 1; }
  get canScrollBackward(): boolean { return this.currentPage > 0; }
  /** false in exported HTML and during the first run in the browser. */
  get isAttached(): boolean { return this.attached.value; }

  /** Used by rememberPagerState(), whose page count can change. */
  setPageCount(pageCount: number): void { this.count.value = pageCount; }

  scrollToPage(page: number): void {
    const to = this.clamp(page);
    this.target.value = null;
    this.page.value = this.settled.value = to;
    this.fraction.value = 0;
    // The page has to exist before the browser can snap to it.
    flushSync();
    this.move(to, "instant");
  }

  /** Resolves when it is there, or when the user went somewhere else. Jumps when reduced motion is on. */
  animateScrollToPage(page: number): Promise<void> {
    const to = this.clamp(page);
    const from = this.currentPage;
    if (!this.element || prefersReducedMotion()) {
      this.scrollToPage(to);
      return Promise.resolve();
    }
    if (to === from && !this.fraction.value) return Promise.resolve();
    if (Math.abs(to - from) > LONGEST_WAY) this.scrollToPage(to - Math.sign(to - from) * LONGEST_WAY);
    this.target.value = to;
    this.move(to, "smooth");
    return new Promise((resolve) => {
      this.waiting.push(resolve);
      this.touch();
    });
  }

  /** Pages were added, removed, or loaded only now: the browser may be somewhere else. */
  align(): void {
    if (!this.moving.value) this.move(this.currentPage, "instant");
  }

  attachment(isVertical: boolean): Attachment {
    return { name: "pagerState", key: this, value: null, setup: (el) => this.watch(el, isVertical) };
  }

  private watch(el: HTMLElement, isVertical: boolean): () => void {
    this.element = el;
    this.isVertical = isVertical;
    this.attached.value = true;
    // All pages get their room now; then the first one can be found.
    flushSync();
    this.move(this.currentPage, "instant");
    const onScroll = () => {
      const { page, fraction } = pageAt(this.position(), this.count.value);
      if (page !== this.page.value) this.keepFocus(page);
      this.page.value = page;
      this.fraction.value = Math.abs(fraction) < 0.002 ? 0 : fraction;
      this.touch();
      // The neighbours have to be there before they come into view.
      flushSync();
    };
    const onEnd = () => { if (!this.fraction.value) this.settle(); };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("scrollend", onEnd);
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => this.align());
    resize?.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("scrollend", onEnd);
      resize?.disconnect();
      if (this.element === el) this.element = null;
      this.settle();
    };
  }

  /** The page with the focus is about to leave. Without this, the next Tab would start at the top of the document. */
  private keepFocus(page: number): void {
    const from = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-k-page]");
    if (from?.parentElement === this.element && Number(from!.dataset.kPage) !== page) this.element!.focus({ preventScroll: true });
  }

  private clamp(page: number): number { return Math.min(Math.max(0, this.count.value - 1), Math.max(0, page)); }
  /** px from one page to the next. */
  private stride(): number {
    const s = getComputedStyle(this.element!);
    const n = (v: string) => parseFloat(v) || 0;
    return this.isVertical
      ? this.element!.clientHeight - n(s.paddingTop) - n(s.paddingBottom) + n(s.rowGap)
      : this.element!.clientWidth - n(s.paddingLeft) - n(s.paddingRight) + n(s.columnGap);
  }
  private position(): number {
    const stride = this.stride();
    return stride > 0 ? Math.abs(this.isVertical ? this.element!.scrollTop : this.element!.scrollLeft) / stride : this.page.value;
  }
  private move(page: number, behavior: "instant" | "smooth"): void {
    const el = this.element;
    if (!el) return;
    const at = page * this.stride();
    // Right-to-left pages count horizontal scrolling down from 0.
    const left = getComputedStyle(el).direction === "rtl" ? -at : at;
    el.scrollTo(this.isVertical ? { top: at, behavior } : { left, behavior });
  }

  private touch(): void {
    this.moving.value = true;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.settle(), IDLE);
  }
  private settle(): void {
    clearTimeout(this.timer);
    this.moving.value = false;
    this.target.value = null;
    this.settled.value = this.page.value;
    for (const resolve of this.waiting.splice(0)) resolve();
  }

  [ADOPT](restored: PagerState): void {
    this.page.value = this.settled.value = restored.page.value;
    this.move(this.page.value, "instant");
  }
}

const saver: Saver<PagerState, number> = {
  save: (state) => state.settledPage || undefined,
  restore: (page) => new PagerState(page, page + 1),
};

export interface PagerStateOptions {
  pageCount: number;
  initialPage?: number;
}
/** The page comes back with the back button and after a reload. */
export const rememberPagerState = ({ pageCount, initialPage = 0 }: PagerStateOptions): PagerState => {
  const state = rememberSaveable(() => new PagerState(initialPage, pageCount), { saver });
  state.setPageCount(pageCount);
  return state;
};
