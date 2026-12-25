import { prefersReducedMotion } from "../../animation/reduced-motion.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { itemStyleAt, keyframesOf, nearestStop, planCarousel, stopsOf, type CarouselItemStyle, type CarouselPlan, type CarouselVariant } from "./carousel-layout.ts";

export interface TrackOptions {
  variant: CarouselVariant;
  gap: number | string;
  itemWidth: number | string;
  /** Corners of an item that is cut to size. */
  itemShape: string;
}

const pxOf = (value: number | string, track: HTMLElement, fallback: number): number => {
  if (typeof value === "number") return value;
  if (/^[\d.]+px$/.test(value)) return parseFloat(value);
  if (/^[\d.]+rem$/.test(value)) return parseFloat(value) * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
  return /^[\d.]+%$/.test(value) ? (parseFloat(value) / 100) * track.clientWidth : fallback;
};

/** Where a carousel is, and how to move it. */
export class CarouselState {
  private readonly at;
  private readonly places = mutableStateOf(0);
  private track: HTMLElement | null = null;
  private read: () => TrackOptions = () => ({ variant: "uncontained", gap: 0, itemWidth: 0, itemShape: "0" });
  private plan: CarouselPlan | null = null;
  private stops: number[] = [];
  private animations: Animation[] = [];
  private frame = 0;
  private width = 0;
  private resizing = 0;

  constructor(initialItem = 0) {
    this.at = mutableStateOf(initialItem);
  }

  /** The item at the start, or the large one. */
  get currentItem(): number { return this.at.value; }
  /** How many places it can stop at. Fewer than there are items when the last ones fit on the screen together. 0 until that is known. */
  get stopCount(): number { return this.places.value; }

  /** Smoothly, or at once with reduced motion on. */
  readonly scrollToItem = (index: number): void => {
    const target = Math.max(0, Math.min((this.stops.length || Infinity) - 1, index));
    if (!Number.isFinite(target)) return; // "the last one" of a row that has not been measured yet
    if (!this.track || !this.stops.length) this.at.value = target;
    else this.move(target, prefersReducedMotion() ? "instant" : "smooth");
  };
  readonly next = (): void => this.scrollToItem(this.currentItem + 1);
  readonly previous = (): void => this.scrollToItem(this.currentItem - 1);
  /** Starts again after the last one. */
  readonly advance = (): void => this.scrollToItem(this.currentItem + 1 >= this.stops.length ? 0 : this.currentItem + 1);

  /** Internal: the list that scrolls. */
  get element(): HTMLElement | null { return this.track; }
  /** Internal. */
  attach(track: HTMLElement, read: () => TrackOptions): () => void {
    this.track = track;
    this.read = read;
    const onScroll = () => { this.frame ||= requestAnimationFrame(() => { this.frame = 0; this.follow(); }); };
    track.addEventListener("scroll", onScroll, { passive: true });
    const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => {
      // A frame later: its height follows from the items, and browsers report an error when that changes right here.
      if (track.clientWidth !== this.width) this.resizing ||= requestAnimationFrame(() => { this.resizing = 0; this.measure(); });
    });
    sizes?.observe(track);
    this.measure();
    return () => {
      track.removeEventListener("scroll", onScroll);
      sizes?.disconnect();
      cancelAnimationFrame(this.frame);
      cancelAnimationFrame(this.resizing);
      this.frame = this.resizing = 0;
      this.clear();
      if (this.track === track) this.track = null;
    };
  }

  /** Internal: sizes, items, or options have changed. */
  readonly measure = (): void => {
    const { track } = this;
    if (!track || !track.clientWidth) return;
    this.width = track.clientWidth;
    const { variant, gap, itemWidth, itemShape } = this.read();
    const items = [...track.children] as HTMLElement[];
    this.clear();
    if (variant === "multi-browse" || variant === "hero") {
      const plan = planCarousel({
        variant, width: track.clientWidth, count: items.length, gap: pxOf(gap, track, 8), preferredWidth: pxOf(itemWidth, track, 240),
      });
      this.plan = plan;
      track.style.setProperty("--k-carousel-item", `${plan.itemWidth}px`);
      track.style.setProperty("--k-carousel-end", `${plan.trailing}px`);
      this.stops = Array.from({ length: plan.stops }, (_, i) => i * plan.step);
      this.arrange(plan, items, itemShape);
    } else {
      this.plan = null;
      const origin = items[0]?.offsetLeft ?? 0;
      this.stops = stopsOf(items.map((item) => Math.abs(item.offsetLeft - origin)), track.scrollWidth - track.clientWidth);
    }
    this.places.value = this.stops.length;
    const target = Math.min(this.at.value, Math.max(0, this.stops.length - 1));
    if (Math.abs(this.scrolled - (this.stops[target] ?? 0)) > 1) this.move(target, "instant");
    this.follow();
  };

  private get scrolled(): number { return Math.abs(this.track?.scrollLeft ?? 0); }
  private get sign(): number { return this.track && getComputedStyle(this.track).direction === "rtl" ? -1 : 1; }

  private move(index: number, behavior: ScrollBehavior): void {
    this.track?.scrollTo({ left: this.sign * (this.stops[index] ?? 0), behavior });
  }

  private follow(): void {
    if (this.stops.length) this.at.value = nearestStop(this.stops, this.scrolled);
    if (!this.plan || this.animations.length || !this.track) return;
    const { itemShape } = this.read();
    const position = this.plan.step ? this.scrolled / this.plan.step : 0;
    [...this.track.children].forEach((item, i) => {
      const style = this.styleOf(itemStyleAt(this.plan!, i, position), itemShape);
      Object.assign((item.firstElementChild as HTMLElement).style, style);
    });
  }

  private styleOf({ shift, inset }: CarouselItemStyle, shape: string): { transform: string; clipPath: string } {
    return { transform: `translateX(${(shift * this.sign).toFixed(2)}px)`, clipPath: `inset(0px ${inset.toFixed(2)}px round ${shape})` };
  }

  /** The browser moves the items together with the scrolling where it can. Otherwise follow() does it once per frame. */
  private arrange(plan: CarouselPlan, items: HTMLElement[], shape: string): void {
    const Timeline = (globalThis as { ScrollTimeline?: new (o: { source: Element; axis: string }) => AnimationTimeline }).ScrollTimeline;
    if (!Timeline || plan.stops < 2) return;
    const timeline = new Timeline({ source: this.track!, axis: "inline" });
    this.animations = items.map((item, i) => (item.firstElementChild as HTMLElement).animate(
      keyframesOf(plan, i).map((frame) => ({ ...this.styleOf(frame, shape), offset: frame.stop / (plan.stops - 1) })), { timeline, fill: "both" },
    ));
  }

  private clear(): void {
    for (const animation of this.animations) animation.cancel();
    this.animations = [];
    this.plan = null;
    if (!this.track) return;
    for (const name of ["--k-carousel-item", "--k-carousel-end"]) this.track.style.removeProperty(name);
    for (const item of this.track.children) {
      const inner = item.firstElementChild as HTMLElement | null;
      if (inner?.hasAttribute("data-k-carousel-item")) Object.assign(inner.style, { transform: "", clipPath: "" });
    }
  }
}

export const rememberCarouselState = (initialItem = 0): CarouselState => remember(() => new CarouselState(initialItem));
