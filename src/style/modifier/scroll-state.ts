import type { Attachment } from "../../host/types.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { rememberSaveable } from "../../saveable/remember-saveable.ts";
import { ADOPT, type Saver } from "../../saveable/saver.ts";
import type { Orientation } from "./drag.ts";

/** Scrolling counts as finished when nothing has moved for this long. Not every browser has the scrollend event. */
const IDLE = 120;

/**
 * Position of one scrolling element. The values are state. `value` changes on every scroll event, so read it in
 * graphicsLayer(() => ...) or derivedStateOf() rather than directly in a large composable.
 */
export class ScrollState {
  private readonly position;
  private readonly end = mutableStateOf(0);
  private readonly viewport = mutableStateOf(0);
  private readonly moving = mutableStateOf(false);
  private element: HTMLElement | null = null;
  private vertical = true;
  private timer = 0;
  private waiting: (() => void)[] = [];

  constructor(initial = 0) {
    this.position = mutableStateOf(initial);
  }

  /** px from the start. */
  get value(): number { return this.position.value; }
  /** The largest possible value; 0 until the size is known. */
  get maxValue(): number { return this.end.value; }
  get viewportSize(): number { return this.viewport.value; }
  get isScrollInProgress(): boolean { return this.moving.value; }
  get canScrollForward(): boolean { return this.position.value < this.end.value; }
  get canScrollBackward(): boolean { return this.position.value > 0; }

  /** Jump, without animation. Before the element exists, this sets where it starts. */
  scrollTo(value: number): void {
    if (!this.element) this.position.value = Math.max(0, value);
    else this.move(value, "instant");
  }
  scrollBy(delta: number): void { this.scrollTo(this.position.value + delta); }

  /** Resolves when it is there, or when the user scrolled somewhere else. Jumps when reduced motion is on. */
  animateScrollTo(value: number): Promise<void> {
    const reduced = !this.element || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      this.scrollTo(value);
      return Promise.resolve();
    }
    this.measure();
    const target = Math.min(this.end.value, Math.max(0, value));
    if (Math.abs(target - this.position.value) < 1) return Promise.resolve();
    this.move(target, "smooth");
    return new Promise((resolve) => {
      this.waiting.push(resolve);
      this.touch();
    });
  }
  animateScrollBy(delta: number): Promise<void> { return this.animateScrollTo(this.position.value + delta); }

  attachment(orientation: Orientation): Attachment {
    return { name: "scrollState", key: this, value: null, setup: (el) => this.watch(el, orientation === "vertical") };
  }

  /** The position from an earlier visit, once the exported HTML has been taken over. */
  [ADOPT](restored: ScrollState): void { this.scrollTo(restored.value); }

  private watch(el: HTMLElement, vertical: boolean): () => void {
    this.element = el;
    this.vertical = vertical;
    if (this.position.value) this.move(this.position.value, "instant");
    const onScroll = () => {
      this.measure();
      this.touch();
    };
    const onEnd = () => this.settle();
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("scrollend", onEnd);
    // The element keeps its size when the content grows, so the content is watched as well.
    const resize = new ResizeObserver(() => this.measure());
    const watchContent = () => {
      resize.disconnect();
      for (const x of [el, ...el.children]) resize.observe(x);
      this.measure();
    };
    const children = new MutationObserver(watchContent);
    children.observe(el, { childList: true });
    watchContent();
    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("scrollend", onEnd);
      resize.disconnect();
      children.disconnect();
      if (this.element === el) this.element = null;
      this.settle();
    };
  }

  private move(value: number, behavior: "instant" | "smooth"): void {
    const el = this.element!;
    // Right-to-left pages count horizontal scrolling down from 0.
    const left = !this.vertical && getComputedStyle(el).direction === "rtl" ? -value : value;
    el.scrollTo(this.vertical ? { top: value, behavior } : { left, behavior });
    if (behavior === "instant") this.measure();
  }

  private measure(): void {
    const el = this.element;
    if (!el) return;
    const [at, content, size] = this.vertical ? [el.scrollTop, el.scrollHeight, el.clientHeight] : [Math.abs(el.scrollLeft), el.scrollWidth, el.clientWidth];
    this.viewport.value = size;
    this.end.value = Math.max(0, content - size);
    // Safari goes past the edges while it bounces.
    this.position.value = Math.min(this.end.value, Math.max(0, at));
  }

  private touch(): void {
    this.moving.value = true;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.settle(), IDLE);
  }

  private settle(): void {
    clearTimeout(this.timer);
    this.moving.value = false;
    for (const resolve of this.waiting.splice(0)) resolve();
  }
}

const saver: Saver<ScrollState, number> = {
  save: (state) => Math.round(state.value) || undefined,
  restore: (value) => new ScrollState(value),
};

/** For Modifier.verticalScroll(state) or horizontalScroll(state). The position comes back with the back button and after a reload. */
export const rememberScrollState = (initial = 0): ScrollState => rememberSaveable(() => new ScrollState(initial), { saver });
