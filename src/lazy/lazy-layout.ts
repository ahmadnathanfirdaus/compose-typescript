import { notePageRestored } from "../saveable/page-position.ts";
import { FastOutSlowInEasing } from "../animation/easing.ts";
import { onEachFrame } from "../animation/frame-clock.ts";
import { prefersReducedMotion } from "../animation/reduced-motion.ts";
import { flushSync } from "../runtime/composer.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { isBusy, isFocused } from "./busy-items.ts";
import type { ListAnimator } from "./list-animator.ts";
import type { LazyItems } from "./lazy-items.ts";
import { LinesModel, type LanesOptions, type LazyModel } from "./lazy-model.ts";
import type { LazyPlacer } from "./lazy-placer.ts";
import { LazySlots, type LazySlot } from "./lazy-slots.ts";
import { needsWindow, overscanOf, shiftOf, windowOf, type Anchor, type Stretch } from "./lazy-window.ts";
import { hasLayout, Scroller, type Axis } from "./scroller.ts";
import type { LazyItemKey, LazyListLayoutInfo } from "./types.ts";

export interface LazyConfig {
  items: LazyItems;
  axis: Axis;
  /** The element around the list was made to scroll it. */
  isBoxed: boolean;
  /** For items in columns of their own height. Passed in, so other lists do not carry it. */
  createLanes?: (options: LanesOptions) => LazyModel;
  placer: LazyPlacer;
  /** px per item, before any was measured. */
  estimate?: number;
  /** How many items the exported HTML holds. */
  initialCount: number;
  /** Up to this many items, all of them stay on the page. */
  minimum: number;
  /** All items stay on the page, and the browser skips those out of sight. */
  keepAll: boolean;
  /** Leaves short lists completely to the browser. */
  isQuietWhenShort?: boolean;
  animator?: ListAnimator;
}

/** What a list needs to come back where it was. */
export interface SavedPosition {
  index: number;
  offset: number;
  /** The first item that was on the page, and px of everything before it, so the page is as high as it was. */
  first: number;
  before: number;
  /** Sizes of the items from `first` on. */
  sizes: number[];
}

/** What the app can see. All of it is state. */
export interface LazyReport {
  index: number;
  offset: number;
  info: LazyListLayoutInfo;
  canScrollForward: boolean;
  canScrollBackward: boolean;
}
export interface LazyListener {
  report(report: LazyReport): void;
  setMoving(moving: boolean): void;
}

interface Goal {
  /** As the app counts. */
  index: number;
  offset: number;
  tries: number;
  /** Comes from an earlier visit. */
  saved?: SavedPosition;
  hasSizes?: boolean;
  since?: number;
}

const NO_SIZES = { first: 0, before: 0, sizes: [] };
/** In tenths of a pixel, to keep what is stored short. */
const rounded = (n: number): number => Math.round(n * 10) / 10;
/** ms to wait for the items of an earlier visit. Later than that, jumping to them would be a surprise. */
const PATIENCE = 10_000;
const DEFAULT_SIZE = 56;
/** Scrolling counts as finished when nothing has moved for this long. Not every browser has the scrollend event. */
const IDLE = 120;
/** A list that starts at the end stays there when the reader is this close to it. */
const NEAR_END = 48;
const MAX_PASSES = 20;
const ANIMATION_MILLIS = 450;

/** On the page now. Lists inside each other, or below each other on one page, share what scrolls them. */
const attached = new Set<LazyLayout>();
/**
 * New elements come without the room for what is left out. WebKit cuts the scroll position off as soon as anything is
 * measured on a page that is too short, so the room comes before the first measurement. For all lists, because a list
 * inside a row has its turn before the one around it.
 */
const makeRoom = (): void => {
  for (const layout of attached) layout.makeRoom();
};

const sizeIn = (scroller: Scroller, axis: Axis, el: HTMLElement): number => {
  const { start, end } = scroller.stretchOf(el);
  const plain = axis === "vertical" ? el.offsetHeight : el.offsetWidth;
  // The exact size, unless something around the list is being scaled.
  return Math.abs(end - start - plain) > 1 && plain ? plain : end - start;
};

/**
 * Decides which items of a list are on the page and keeps the reader's place while sizes, items, and the width change.
 *
 * Every change goes through update(): measure what is there, give the rest room, put the reader back where they were,
 * and render more when the screen is not covered. Composing more items ends in another update().
 */
export class LazyLayout {
  private readonly revision = mutableStateOf(0);
  private slots = new LazySlots();
  private readonly sizes = new Map<LazyItemKey, number>();
  private readonly lanes = new Map<LazyItemKey, number>();
  private readonly estimates = new Map<LazyItemKey | undefined, number>();
  private readonly elements = new Set<Element>();
  private config: LazyConfig | null = null;
  private list: HTMLElement | null = null;
  private scroller: Scroller | null = null;
  private observer: ResizeObserver | null = null;
  private model: LazyModel | null = null;
  /** Units on the page, and others that are kept for a reason. */
  private window: readonly [number, number] | null = null;
  private extra: number[] = [];
  /** Asked for by elementAt(), so nothing takes it away before it was found. */
  private asked: number | null = null;
  private columns = 1;
  private gap = 0;
  private canMeasure = true;
  private isPrinting = false;
  private passes = 0;
  /** Other items are needed; they are composed next. */
  private isStale = false;

  private anchors: Anchor[] = [];
  private anchoredAt = 0;
  private isAtEnd = false;
  private goal: Goal | null = null;
  /** Corrections that wait until scrolling is over: changing the position would stop a finger or a throw. */
  private drift = 0;
  private isMoving = false;
  /** Where a finger is, while it is on the screen. */
  private touched: Node | null = null;
  private expected = NaN;
  private velocity = 0;
  private last = { position: 0, time: 0 };
  private timer = 0;
  private stopAnimation: (() => void) | null = null;

  constructor(private readonly listener: LazyListener) {}

  // While composing

  /** The slots to compose now. Reading it makes the caller run again when others are needed. */
  compose(config: LazyConfig): LazySlot[] {
    void this.revision.value;
    this.isStale = false;
    const before = this.config;
    const isNew = before?.items !== config.items;
    this.config = config;
    if (isNew) {
      if (before && this.list && config.animator) config.animator.capture(this.slots.shown, before.items);
      this.adoptItems();
    }
    return this.slots.assign(config.items, this.placesToShow(config), !isNew);
  }

  get isLazy(): boolean {
    const { config } = this;
    return Boolean(config && !config.keepAll && this.canMeasure && !this.isPrinting && config.items.count > config.minimum);
  }
  /** For grids: how many columns the browser made. null until that is known. */
  get columnCount(): number | null { return this.model ? this.columns : null; }

  private placesToShow(config: LazyConfig): number[] {
    const { count } = config.items;
    const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
    // Exported HTML and the first run in the browser: nothing is measured yet.
    if (!this.list && !config.keepAll) return range(...this.firstPlaces(config));
    if (!this.isLazy) return range(0, count - 1);
    if (!this.model || !this.window) return this.placesFromBefore(config) ?? range(...this.firstPlaces(config));
    const units = new Set([...this.extra, ...range(...this.window)]);
    return [...units].filter((unit) => unit >= 0 && unit < this.model!.count).sort((a, b) => a - b).flatMap((unit) => range(...this.model!.placesOf(unit)));
  }
  private firstPlaces({ items, initialCount }: LazyConfig): readonly [number, number] {
    const start = this.goal ? items.mirror(Math.min(this.goal.index, items.count - 1)) - (items.reversed ? initialCount - 1 : 0)
      : items.reversed ? items.count - initialCount : 0;
    const from = Math.max(0, Math.min(items.count - initialCount, start));
    return [from, Math.min(items.count, from + initialCount) - 1];
  }

  /** Until it is known what fits, the rows that are there stay. They can be all rows, e.g. after printing. */
  private placesFromBefore({ items }: LazyConfig): number[] | null {
    const known = this.slots.shown.map((slot) => items.placeOf(slot.key)).filter((place) => place !== undefined);
    if (!known.length) return null;
    const from = Math.min(...known);
    const to = Math.min(Math.max(...known), from + known.length * 2);
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  }

  /** The items changed: the same rows stay on the page, wherever they are now. */
  private adoptItems(): void {
    const { items } = this.config!;
    const oldModel = this.model;
    const oldWindow = this.window;
    this.model = null;
    this.window = null;
    this.passes = 0;
    if (!oldModel || !oldWindow || !this.isLazy) return;
    this.buildModel();
    const model = this.model!;
    const inWindow: number[] = [];
    const others: number[] = [];
    for (const slot of this.slots.shown) {
      const place = items.placeOf(slot.key);
      if (place === undefined) continue;
      const unit = oldModel.unitOf(slot.place);
      (unit >= oldWindow[0] && unit <= oldWindow[1] ? inWindow : others).push(model.unitOf(place));
    }
    const length = oldWindow[1] - oldWindow[0];
    // Without any of the old rows, stay at the same position in the list.
    const from = inWindow.length ? Math.min(...inWindow) : Math.max(0, Math.min(oldWindow[0], model.count - 1 - length));
    const to = inWindow.length ? Math.max(...inWindow) : from;
    this.window = [from, Math.min(model.count - 1, Math.max(from + length, Math.min(to, from + length * 2)))];
    this.extra = others;
  }

  // Connecting to the page

  /** Called when the list is on the page. */
  attach(list: HTMLElement): () => void {
    const { axis, isBoxed } = this.config!;
    this.list = list;
    makeRoom();
    const scroller = (this.scroller = new Scroller(list, axis, isBoxed ? list.parentElement : null));
    this.last = { position: scroller.position(), time: performance.now() };
    attached.add(this);
    if (this.config!.items.reversed && !this.goal) this.isAtEnd = true;

    const controller = new AbortController();
    const { signal } = controller;
    const passive = { signal, passive: true, capture: true };
    document.addEventListener("scroll", (e) => { if (scroller.moves(e.target, list)) this.onScroll(); }, passive);
    document.addEventListener("scrollend", (e) => { if (scroller.moves(e.target, list)) this.settle(); }, passive);
    window.addEventListener("resize", () => this.refresh(), { signal });
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) window.addEventListener(type, () => this.onUser(), passive);
    window.addEventListener("touchstart", (e) => this.onTouch(e, signal), passive);
    // Paper has no scrolling, so everything has to be there.
    window.addEventListener("beforeprint", () => this.setPrinting(true), { signal });
    window.addEventListener("afterprint", () => this.setPrinting(false), { signal });

    if (typeof ResizeObserver !== "undefined") {
      this.observer = new ResizeObserver(() => this.refresh());
      this.observer.observe(list);
      for (const box of [...scroller.boxes, document.body]) this.observer.observe(box);
    }
    return () => {
      attached.delete(this);
      controller.abort();
      clearTimeout(this.timer);
      this.stopAnimation?.();
      this.observer?.disconnect();
      this.observer = null;
      this.elements.clear();
      this.rememberPlace();
      this.list = this.scroller = null;
    };
  }

  /** A state that outlives its list, e.g. in a ViewModel, brings the next one to the same place. */
  private rememberPlace(): void {
    const saved = this.save();
    this.goal = saved && { index: saved.index, offset: saved.offset, tries: 0, saved, since: performance.now() };
    this.slots = new LazySlots();
    this.model = this.window = null;
    this.extra = [];
    this.anchors = [];
    this.drift = 0;
    if (this.isMoving) this.listener.setMoving(false);
    this.isMoving = false;
  }

  /** Called when the composed items are on the page. */
  committed(): void {
    if (!this.list) return;
    this.config!.animator?.hold?.(this.list);
    this.update();
    if (!this.isStale) this.config!.animator?.play(this.slots.shown, this.config!.items, this.list);
    // Not right away: an observer that gets new targets from its own callback makes browsers report an error.
    requestAnimationFrame(() => this.observeItems());
  }

  private observeItems(): void {
    if (!this.observer || this.isLeftAlone) return;
    const wanted = new Set<Element>();
    for (const { element, extra } of this.slots.shown) for (const el of [element.current, extra.current]) if (el?.isConnected) wanted.add(el);
    for (const el of this.elements) if (!wanted.has(el)) this.observer.unobserve(el);
    for (const el of wanted) if (!this.elements.has(el)) this.observer.observe(el);
    this.elements.clear();
    for (const el of wanted) this.elements.add(el);
  }

  private get isLeftAlone(): boolean {
    return Boolean(this.config?.isQuietWhenShort && !this.isLazy);
  }
  private setPrinting(isPrinting: boolean): void {
    if (this.isPrinting === isPrinting) return;
    this.isPrinting = isPrinting;
    this.rerender();
    flushSync();
  }

  // Events

  private refresh(): void {
    this.passes = 0;
    this.update();
    flushSync();
  }

  private onScroll(): void {
    const position = this.scroller!.position();
    // Something further out moved, which can bring another part of the box into view.
    if (position === this.last.position && Number.isNaN(this.expected)) return this.refresh();
    const now = performance.now();
    const elapsed = now - this.last.time;
    if (elapsed > 0) {
      const speed = (position - this.last.position) / Math.max(elapsed, 8);
      // Jumps with the scrollbar have no direction worth preparing for.
      this.velocity = elapsed > 200 ? 0 : (this.velocity + speed) / 2;
    }
    this.last = { position, time: now };
    const isOwn = Math.abs(position - this.expected) < 1.5;
    this.expected = NaN;
    if (!isOwn) this.isAtEnd = this.isNearEnd();
    if (!isOwn || this.isMoving) this.touch();
    this.refresh();
  }
  /** Listens at the element that was touched: once it is off the page, nothing around it hears that the finger left. */
  private onTouch({ target }: TouchEvent, signal: AbortSignal): void {
    if (!target) return;
    this.touched = target as Node;
    const onEnd = (e: Event) => {
      if ((e as TouchEvent).touches?.length) return;
      this.touched = null;
      if (this.isMoving) this.touch();
    };
    for (const type of ["touchend", "touchcancel"]) target.addEventListener(type, onEnd, { signal, passive: true });
  }
  private onUser(): void {
    this.stopAnimation?.();
    if (this.goal?.saved) this.goal = null;
  }

  private touch(): void {
    if (!this.isMoving) this.listener.setMoving(true);
    this.isMoving = true;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.settle(), IDLE);
  }
  private settle(): void {
    clearTimeout(this.timer);
    if (!this.isMoving || this.stopAnimation) return;
    // A finger that rests on the screen can still go on.
    if (this.touched) return;
    this.isMoving = false;
    this.velocity = 0;
    this.listener.setMoving(false);
    if (!this.scroller) return;
    this.applyDrift();
    this.refresh();
  }

  // Going somewhere

  /** Puts an item at the start of the visible part. Works before the list is on the page too. */
  scrollTo(index: number, offset: number): void {
    this.stopAnimation?.();
    this.jumpTo({ index: Math.max(0, index), offset, tries: 0 });
  }
  restore(saved: SavedPosition): void {
    this.isAtEnd = false;
    this.jumpTo({ index: saved.index, offset: saved.offset, tries: 0, saved, since: performance.now() });
  }
  private jumpTo(goal: Goal): void {
    this.goal = goal;
    this.isAtEnd = false;
    this.passes = 0;
    if (!this.list) return;
    this.applyDrift();
    this.rerender();
    flushSync();
  }

  /** Resolves when it is there, or when the reader scrolled somewhere else. */
  animateTo(index: number, offset: number): Promise<void> {
    this.stopAnimation?.();
    const goal: Goal = { index: Math.max(0, index), offset, tries: 0 };
    if (!this.list || !this.model && this.isLazy || prefersReducedMotion()) {
      this.jumpTo(goal);
      return Promise.resolve();
    }
    // A long way is not worth watching: start close by.
    const { start, end } = this.scroller!.viewport();
    const longest = (end - start) * 2;
    const distance = this.distanceTo(goal);
    if (Math.abs(distance) > longest) {
      this.scroll(distance - Math.sign(distance) * longest);
      this.refresh();
    }
    return new Promise((resolve) => {
      let startTime = NaN;
      let done = 0;
      const stop = () => {
        cancel();
        this.stopAnimation = null;
        this.settle();
        resolve();
      };
      const cancel = onEachFrame((time) => {
        if (Number.isNaN(startTime)) startTime = time;
        const fraction = Math.min(1, (time - startTime) / ANIMATION_MILLIS);
        if (fraction === 1) {
          stop();
          this.jumpTo(goal);
          return;
        }
        const eased = FastOutSlowInEasing(fraction);
        // Asked again for every step, because the rows on the way turn out higher or lower.
        this.scroll((this.distanceTo(goal) * (eased - done)) / (1 - done));
        done = eased;
        this.refresh();
      });
      this.stopAnimation = stop;
      this.touch();
    });
  }

  scrollBy(delta: number): void {
    if (!this.list) return;
    this.applyDrift();
    this.scroll(delta);
    this.refresh();
  }

  /** The element of an item, which is put on the page for it when needed. */
  elementAt(index: number): HTMLElement | null {
    const items = this.config?.items;
    if (!items || index >= items.count) return null;
    const key = items.keyAt(items.mirror(index));
    const find = () => this.slots.shown.find((slot) => slot.key === key)?.element.current ?? null;
    if (find() || !this.model || !this.list) return find();
    this.asked = this.model.unitOf(items.mirror(index));
    this.extra.push(this.asked);
    this.rerender();
    try {
      flushSync();
    } finally {
      this.asked = null;
    }
    return find();
  }

  /** null at the start, where a list begins anyway. */
  save(): SavedPosition | null {
    const { goal } = this;
    if (goal && !this.isTooLate(goal)) return goal.saved ?? { index: goal.index, offset: goal.offset, ...NO_SIZES };
    if (!this.isLeftAlone) return this.savedPosition();
    // Nobody followed a short list until now. After a reload its items come later than the browser would scroll.
    if (!this.list || !hasLayout()) return null;
    this.scroller!.locate();
    this.record();
    const position = this.savedPosition();
    this.anchors = [];
    return position;
  }
  private savedPosition(): SavedPosition | null {
    const { config, model } = this;
    const { items } = config ?? {};
    const first = this.anchors.find((anchor) => !anchor.element);
    const place = first && items?.placeOf(first.key);
    if (!items || !first || place === undefined || (items.reversed && this.isAtEnd)) return null;
    if (items.reversed) return { index: this.lastReport!.index, offset: this.lastReport!.offset, ...NO_SIZES };
    if (!this.isPastStart) return null;
    const position = { index: place, offset: rounded(this.startInset - first.distance) };
    if (!(model instanceof LinesModel) || !this.window) return { ...position, ...NO_SIZES };
    const [start] = model.placesOf(this.window[0]);
    return {
      ...position, first: start, before: rounded(model.offsetOf(this.window[0])),
      sizes: this.slots.shown.filter((slot) => slot.place >= start).map((slot) => rounded(this.sizes.get(slot.key) ?? 0)),
    };
  }

  // The work

  private rerender(): void {
    this.isStale = true;
    this.revision.value++;
  }

  private update(): void {
    const { list, config, scroller } = this;
    if (!list || !config || !scroller || (this.isLeftAlone && !this.goal)) return;
    makeRoom();
    if (!hasLayout()) {
      if (!this.canMeasure) return;
      this.canMeasure = false;
      return this.rerender();
    }
    // Behind a closed tab or panel. The observer reports when it opens.
    if (!list.getClientRects().length) return;
    if (!this.canMeasure) {
      this.canMeasure = true;
      this.rerender();
    }

    scroller.locate();
    this.noteCutOff();
    if (!this.isLazy) {
      this.model = this.window = null;
      this.drift = 0;
      config.placer(list, null, this.slots.shown);
      // With everything on the page, the browser keeps the place by itself.
      if (!config.keepAll || this.goal || config.items.reversed) this.keepPosition();
      this.record();
      if (this.isLeftAlone) this.anchors = [];
      return;
    }

    this.readColumns();
    if (!this.model) this.buildModel();
    this.measure();
    if (this.drift && !this.canHide(this.drift)) this.applyDrift();
    this.place();
    // Room for the other items can be what makes the box scroll.
    scroller.locate();
    this.keepPosition();
    this.cover();
    this.record();
  }

  /** The page became shorter than where this list scrolled to a moment ago. That was not the reader either. */
  private noteCutOff(): void {
    if (Number.isNaN(this.expected)) return;
    const { before, after } = this.scroller!.room();
    if (before < this.expected && after < 1) this.expected = this.last.position = before;
  }

  private readColumns(): void {
    const style = getComputedStyle(this.list!);
    const tracks = style.gridTemplateColumns;
    const columns = this.config!.axis === "vertical" && tracks && tracks !== "none" ? tracks.split(" ").length : 1;
    const gap = parseFloat(this.config!.axis === "vertical" ? style.rowGap : style.columnGap) || 0;
    if (columns === this.columns && gap === this.gap) return;
    this.columns = columns;
    this.gap = gap;
    this.lanes.clear();
    this.model = this.window = null;
    this.extra = [];
  }

  private typeOf(place: number): LazyItemKey | undefined {
    const { items } = this.config!;
    // Headers are seldom as high as the rows below them.
    return items.isHeader(place) ? "\u0000header" : items.typeAt(place);
  }
  private readonly sizeOf = (place: number): number => {
    const { estimate, items } = this.config!;
    return this.sizes.get(items.keyAt(place)) ?? estimate ?? this.estimates.get(this.typeOf(place)) ?? this.estimates.values().next().value ?? DEFAULT_SIZE;
  };

  private buildModel(): void {
    const { items, createLanes } = this.config!;
    const options = {
      count: items.count, columns: this.columns, gap: this.gap, sizeOf: this.sizeOf,
      ...(items.hasSpans && { spanAt: (place: number) => items.spanAt(place) }),
    };
    this.model = createLanes?.({ ...options, laneBefore: (place) => this.lanes.get(items.keyAt(place)) }) ?? new LinesModel(options);
    this.applySavedSizes();
  }
  /** Makes everything before the saved position exactly as high as it was, although nothing of it was measured. */
  private applySavedSizes(): void {
    const { model, goal } = this;
    const { items } = this.config!;
    if (!goal?.saved || goal.hasSizes || goal.index >= items.count || !(model instanceof LinesModel)) return;
    goal.hasSizes = true;
    const { first, before, sizes } = goal.saved;
    sizes.forEach((size, i) => { if (size && first + i < items.count) this.keepSize(model.unitOf(first + i), size); });
    const units = model.unitOf(first);
    if (!before) return;
    for (let unit = 0; unit < units; unit++) this.keepSize(unit, Math.max(0, before / units - this.gap));
  }
  private keepSize(unit: number, size: number): boolean {
    const { items } = this.config!;
    const [first, last] = this.model!.placesOf(unit);
    for (let place = first; place <= last; place++) this.sizes.set(items.keyAt(place), size);
    return this.model!.resize(unit, size);
  }

  private measure(): void {
    const { items, axis, estimate } = this.config!;
    const seen = new Map<number, number>();
    const byType = new Map<LazyItemKey | undefined, { sum: number; count: number }>();
    for (const slot of this.slots.shown) {
      const el = slot.element.current;
      // Changed since these slots were composed; the next run is on its way.
      if (!el?.isConnected || items.keyAt(slot.place) !== slot.key) continue;
      const size = sizeIn(this.scroller!, axis, el) + (slot.extra.current?.isConnected ? sizeIn(this.scroller!, axis, slot.extra.current) : 0);
      const unit = this.model!.unitOf(slot.place);
      seen.set(unit, Math.max(seen.get(unit) ?? 0, size));
      const type = this.typeOf(slot.place);
      const known = byType.get(type) ?? { sum: 0, count: 0 };
      byType.set(type, { sum: known.sum + size, count: known.count + 1 });
    }
    for (const [unit, size] of seen) {
      this.keepSize(unit, size);
      if (this.model!.laneOf) this.lanes.set(items.keyAt(unit), this.model!.laneOf(unit));
    }
    if (estimate !== undefined) return;
    // Settled once: an average that keeps changing would keep moving everything that was never shown.
    const fresh = [...byType].filter(([type, { sum }]) => sum > 0 && !this.estimates.has(type));
    if (!fresh.length) return;
    for (const [type, { sum, count }] of fresh) this.estimates.set(type, sum / count);
    this.buildModel();
  }

  makeRoom(): void {
    if (this.isLazy && this.model) this.place();
  }
  private place(): void {
    const { model, window: shown, drift, gap } = this;
    const { axis, placer } = this.config!;
    const slots = this.slots.shown;
    const holes = new Map<number, number>();
    let previous = -1;
    // Before the first run with a window, the slots are what the exported HTML holds.
    const from = shown?.[0] ?? (slots.length ? model!.unitOf(slots[0].place) : 0);
    for (const slot of slots) {
      const unit = model!.unitOf(slot.place);
      if (unit === previous) continue;
      const hole = previous < 0 ? model!.offsetOf(unit) : model!.offsetOf(unit) - model!.offsetOf(previous) - model!.sizeOf(previous) - gap;
      holes.set(unit, Math.max(0, unit === from ? hole - drift : hole));
      previous = unit;
    }
    const tail = previous < 0 ? 0 : Math.max(0, model!.total - model!.offsetOf(previous) - model!.sizeOf(previous));
    placer(this.list!, { model: model!, slots, axis, drift, tail, holeBefore: (slot) => holes.get(model!.unitOf(slot.place)) ?? 0 }, slots);
  }

  /** Changing sizes moved the content; the reader should not notice. */
  private keepPosition(): void {
    const scroller = this.scroller!;
    const view = scroller.viewport();
    if (this.goal) return this.approach(this.goal);
    if (this.config!.items.reversed && this.isAtEnd) {
      return this.scroll(scroller.stretchOf(this.list!).end - view.end + this.endPadding());
    }
    const shift = shiftOf(this.anchors, scroller.position() - this.anchoredAt, ({ key, element }) => {
      const row = this.slots.shown.find((slot) => slot.key === key)?.element.current;
      if (!row?.isConnected) return undefined;
      return scroller.stretchOf(element && row.contains(element) ? element : row).start - view.start;
    });
    if (Math.abs(shift) < 0.5) return;
    if (this.isLazy && this.isMoving && !this.stopAnimation && this.canHide(this.drift + shift)) {
      this.drift += shift;
      return this.place();
    }
    this.applyDrift();
    this.scroll(shift, true);
  }
  /** A difference is hidden in the room for items that are left out. Close to the start there is none. */
  private canHide(drift: number): boolean {
    const { model, window: shown } = this;
    if (!model || !shown || shown[0] === 0) return false;
    const before = this.slots.shown.findLast((slot) => model.unitOf(slot.place) < shown[0]);
    const end = before ? model.offsetOf(model.unitOf(before.place)) + model.sizeOf(model.unitOf(before.place)) : 0;
    return model.offsetOf(shown[0]) - end >= drift;
  }
  private applyDrift(): void {
    const { drift } = this;
    if (!drift || !this.model) return;
    this.drift = 0;
    this.place();
    this.scroll(drift, true);
  }

  /** A correction moves the page together with its content, so for the reader nothing was scrolled. */
  private scroll(delta: number, isCorrection = false): void {
    if (Math.abs(delta) < 0.5) return;
    const before = this.scroller!.position();
    this.scroller!.scrollBy(delta);
    this.expected = this.scroller!.position();
    this.last.position = this.expected;
    if (!isCorrection) return;
    this.anchoredAt += this.expected - before;
    // Another list with the same scroller would take this for the reader, and correct it once more.
    for (const other of attached) {
      if (other === this || other.scroller!.element !== this.scroller!.element) continue;
      other.anchoredAt += this.expected - before;
      other.expected = other.last.position = this.expected;
    }
  }

  private isNearEnd(): boolean {
    const scroller = this.scroller!;
    return scroller.stretchOf(this.list!).end + this.endPadding() - scroller.viewport().end < NEAR_END;
  }
  /** Space inside the box, after the list. */
  private endPadding(): number {
    const box = this.scroller!.element;
    return box ? parseFloat(getComputedStyle(box)[this.config!.axis === "vertical" ? "paddingBottom" : "paddingRight"]) || 0 : 0;
  }
  /** What covers the start of the visible part, such as an app bar. */
  private inset(): number {
    if (this.config!.axis !== "vertical") return 0;
    const box = this.scroller!.element ?? document.documentElement;
    return (parseFloat(getComputedStyle(this.list!).scrollMarginTop) || 0) + (parseFloat(getComputedStyle(box).scrollPaddingTop) || 0);
  }

  /** How far to scroll until the item is where it should be. */
  private distanceTo({ index, offset }: Goal): number {
    const { items } = this.config!;
    if (!items.count) return 0;
    const place = items.mirror(Math.min(index, items.count - 1));
    const scroller = this.scroller!;
    const view = scroller.viewport();
    const el = this.slots.shown.find((slot) => slot.place === place && !slot.isHeader)?.element.current;
    let at: Stretch;
    if (el?.isConnected) at = scroller.stretchOf(el);
    else if (this.model) {
      const unit = this.model.unitOf(place);
      const start = this.origin() + this.model.offsetOf(unit) - this.drift;
      at = { start, end: start + this.model.sizeOf(unit) };
    } else return 0;
    return items.reversed ? at.end - offset - view.end + this.endPadding() : at.start + offset - view.start - this.inset();
  }
  private isTooLate({ since }: Goal): boolean {
    return this.list !== null && since !== undefined && performance.now() - since > PATIENCE;
  }
  private approach(goal: Goal): void {
    const { items } = this.config!;
    if (this.isTooLate(goal)) {
      this.goal = null;
      return;
    }
    // The items of an earlier visit can still be on their way.
    if (goal.index >= items.count && (goal.saved || !items.count)) return;
    const place = items.mirror(Math.min(goal.index, items.count - 1));
    this.scroll(this.distanceTo(goal));
    const isShown = this.slots.shown.some((slot) => slot.place === place && slot.element.current?.isConnected);
    const left = isShown ? Math.abs(this.distanceTo(goal)) : Infinity;
    if (left < 1 && goal.saved && !this.scroller!.element) notePageRestored();
    // Near the end of the page it stays short of the goal.
    if (left < 1 || ++goal.tries > 6) this.goal = null;
  }

  private origin(): number {
    const list = this.list!;
    const style = getComputedStyle(list);
    const padding = this.config!.axis === "vertical" ? style.paddingTop : style.direction === "rtl" ? style.paddingRight : style.paddingLeft;
    return this.scroller!.stretchOf(list).start + (parseFloat(padding) || 0);
  }
  /** The visible part, as the model counts. */
  private view(): Stretch {
    const { start, end } = this.scroller!.viewport();
    const origin = this.origin() - this.drift;
    return { start: start - origin, end: end - origin };
  }

  /** Renders other items when the visible part is not covered. */
  private cover(): void {
    const model = this.model!;
    const { items } = this.config!;
    if (!model.count) return;
    const view = this.view();
    const overscan = overscanOf(view.end - view.start, this.velocity);
    const headers = items.headers();
    const current = headers.length ? headers.findLast((place) => model.offsetOf(model.unitOf(place)) <= view.start) : undefined;
    const header = current === undefined ? null : model.unitOf(current);
    const isMissing = (unit: number | null) => unit !== null && !this.extra.includes(unit) && !(this.window && unit >= this.window[0] && unit <= this.window[1]);
    if (this.window && !isMissing(header) && !needsWindow(model, view, overscan, this.window)) return;
    if (++this.passes > MAX_PASSES) return;
    const next = windowOf(model, view, overscan);
    const extra = new Set(header === null ? [] : [header]);
    if (this.asked !== null && this.asked < model.count) extra.add(this.asked);
    for (const slot of this.slots.shown) {
      const unit = model.unitOf(slot.place);
      const el = slot.element.current;
      if (!el || (unit >= next[0] && unit <= next[1]) || !(isBusy(el) || el.contains(this.touched))) continue;
      extra.add(unit);
      // The Tab key goes on from here, so there has to be something next to it.
      if (isFocused(el)) for (const near of [unit - 1, unit + 1]) if (near >= 0 && near < model.count) extra.add(near);
    }
    this.window = next;
    this.extra = [...extra];
    this.rerender();
  }

  // What others see

  private isPastStart = false;
  private startInset = 0;
  private lastReport: LazyReport | null = null;

  /** Remembers where the reader is, and tells the app. */
  private record(): void {
    const scroller = this.scroller!;
    const { items } = this.config!;
    const view = scroller.viewport();
    const list = scroller.stretchOf(this.list!);
    const listEnd = list.end + this.endPadding();
    if (!this.goal) this.isAtEnd = this.isNearEnd();
    const visible = this.visibleSlots(view);

    // While the start of the list is on the screen, new items at the start are news to show.
    this.isPastStart = list.start < view.start - 0.5;
    const isKept = this.isPastStart || items.reversed;
    this.anchoredAt = scroller.position();
    this.anchors = isKept ? visible.map(({ slot, at }) => ({ key: slot.key, distance: at.start - view.start })) : [];
    const [first] = visible;
    // Looks inside a row that is partly scrolled away, so an image that loads above the visible part does not push it down.
    const element = first && isKept && !items.reversed ? this.firstInside(first.slot.element.current!, view) : null;
    if (first && element) this.anchors.unshift({ key: first.slot.key, element, distance: scroller.stretchOf(element).start - view.start });

    const infos = visible.map(({ slot, at }) => ({
      index: items.mirror(slot.place), key: slot.key, size: at.end - at.start, offset: items.reversed ? view.end - at.end : at.start - view.start,
    }));
    if (items.reversed) infos.reverse();
    const inset = (this.startInset = items.reversed ? 0 : this.inset());
    const top = infos.find((info) => info.offset + info.size > inset + 0.5) ?? infos[0];
    this.lastReport = {
      index: top?.index ?? 0, offset: top ? Math.max(0, Math.round(inset - top.offset)) : 0,
      info: { visibleItemsInfo: infos, viewportSize: view.end - view.start, totalItemsCount: items.count },
      canScrollForward: items.reversed ? this.isPastStart : listEnd > view.end + 1, canScrollBackward: items.reversed ? listEnd > view.end + 1 : this.isPastStart,
    };
    this.listener.report(this.lastReport);
  }

  /** The outermost element that starts in the visible part, or the deepest one that reaches into it. */
  private firstInside(row: HTMLElement, view: Stretch): Element | null {
    let found: Element | null = null;
    for (let at: Element | undefined = row, depth = 0; at && depth < 8; depth++) {
      if (this.scroller!.stretchOf(at).start >= view.start) return at;
      found = at;
      at = [...at.children].find((child) => {
        const { start, end } = this.scroller!.stretchOf(child);
        return end > Math.max(start, view.start) && start < view.end;
      });
    }
    return found === row ? null : found;
  }

  private visibleSlots(view: Stretch): { slot: LazySlot; at: Stretch }[] {
    const scroller = this.scroller!;
    // A sticky header is not where its place in the list is.
    const slots = this.slots.shown.filter((slot) => !slot.isHeader && slot.element.current?.isConnected);
    const stretch = (slot: LazySlot) => scroller.stretchOf(slot.element.current!);
    const inOrder = !this.config!.createLanes;
    let first = 0;
    // Thousands of rows can be on the page when nothing is left out.
    if (inOrder && slots.length > 100) {
      let high = slots.length;
      while (first < high) {
        const middle = (first + high) >> 1;
        if (stretch(slots[middle]).end <= view.start) first = middle + 1;
        else high = middle;
      }
    }
    const visible: { slot: LazySlot; at: Stretch }[] = [];
    for (let i = first; i < slots.length; i++) {
      const at = stretch(slots[i]);
      if (at.start >= view.end && inOrder) break;
      if (at.end > view.start && at.start < view.end) visible.push({ slot: slots[i], at });
    }
    return visible;
  }
}
