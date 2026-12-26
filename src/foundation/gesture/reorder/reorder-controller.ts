import { cssTimingOf } from "../../../animation/css-timing.ts";
import { boundsOf, shiftBetween, type Bounds } from "../../../animation/shared/geometry.ts";
import { ShiftAnimator } from "../../../animation/shared/shift-animator.ts";
import { spring, Spring } from "../../../animation/specs.ts";
import type { ElementRef } from "../../../host/types.ts";
import { flushSync } from "../../../runtime/composer.ts";
import { mutableStateOf, type State } from "../../../runtime/state.ts";
import type { PointerOffset } from "../../../style/modifier/pointer-input.ts";
import { AutoScroll } from "../drag/auto-scroll.ts";
import { ARROWS, type ArrowDirection } from "../drag/direction.ts";
import { DragPreview } from "../drag/drag-preview.ts";
import { announce } from "../../../basic/text/live-region.ts";
import type { ReorderGroup } from "./reorder-group.ts";
import { columnsOf, nearestCell, nearestSlot, placesAfterMove, placesAround } from "./reorder-geometry.ts";

export type ItemKey = string | number;
export type ReorderLayout = "column" | "row" | "grid";

/** Read aloud. Positions count from 1. The framework has no words of its own, because it does not know the language. */
export interface ReorderLabels<T> {
  /** Read together with an item, e.g. "Press Space to pick up, arrow keys to move, Space to drop, Escape to cancel". */
  instructions?: string;
  /** e.g. "Picked up Beach, 2 of 5" */
  pickedUp?: (item: T, position: number, count: number) => string;
  /** e.g. "3 of 5". `list` is the label of the list it is in now. */
  moved?: (item: T, position: number, count: number, list: string) => string;
  dropped?: (item: T, position: number, count: number, list: string) => string;
  cancelled?: (item: T) => string;
}

/** What the controller needs from the latest props. */
export interface ReorderSource<T> {
  label: string;
  items: readonly T[];
  itemKey: (item: T) => ItemKey;
  onMove: (from: number, to: number) => void;
  labels?: ReorderLabels<T>;
  layout: ReorderLayout;
  onDragStarted?: (item: T) => void;
  onDragStopped?: (item: T) => void;
}

interface Held<T> {
  item: T;
  key: ItemKey;
  element: HTMLElement;
  from: number;
  /** The list it is shown in now, and its place there. */
  host: ReorderController<T>;
  slot: number;
  size: { width: number; height: number };
  /** Absent when it is moved with the keyboard. */
  preview: DragPreview | null;
  grabbed: PointerOffset;
  at: PointerOffset;
  /** Where the pointer was when the order last changed. */
  changedAt: PointerOffset;
}

const HELD = "data-k-held";
/** In a grid, the cells around the pointer move when the order changes. A little movement has to follow before it changes again. */
const GRID_REST = 8;
const glide = cssTimingOf(spring({ stiffness: Spring.StiffnessMediumLow }));

/**
 * Runs one reorderable list. While something is held, only the CSS order of the items changes. The page itself stays
 * as it is, so the pointer, the focus, and playing videos are not lost. The app hears about the move once, at the end.
 */
export class ReorderController<T> {
  readonly container: ElementRef = { current: null };
  readonly guestRef: ElementRef = { current: null };
  /** Room for an item from another list. */
  readonly guest = mutableStateOf<{ width: number; height: number } | null>(null);
  readonly heldKey = mutableStateOf<ItemKey | null>(null);
  private readonly elements = new Map<ItemKey, HTMLElement>();
  private readonly animators = new WeakMap<HTMLElement, ShiftAnimator>();
  private held: Held<T> | null = null;
  private keyboard: AbortController | null = null;
  private committing = false;
  private readonly scroll = new AutoScroll(() => this.look());

  constructor(private readonly source: State<ReorderSource<T>>, private readonly group: () => ReorderGroup<T> | undefined) {}

  get label(): string { return this.source.value.label; }
  private get count(): number { return this.source.value.items.length; }

  addItem(key: ItemKey, element: HTMLElement): () => void {
    this.elements.set(key, element);
    return () => {
      if (this.elements.get(key) === element) this.elements.delete(key);
      if (this.held?.element === element && !this.committing) this.cancel();
    };
  }

  /** Something else changed the list while an item was held. */
  itemsChanged(): void {
    const { held } = this;
    if (!held || this.committing) return;
    const from = this.indexOf(held.key);
    if (from < 0) return this.cancel();
    held.from = from;
    held.slot = Math.min(held.slot, held.host === this ? this.count - 1 : held.host.count);
    held.host.arrange(held);
  }

  // With a pointer

  pickUp(key: ItemKey, at: PointerOffset): void {
    const held = this.hold(key, at);
    if (!held) return;
    held.preview = new DragPreview(held.element);
    held.element.setAttribute(HELD, "pointer");
  }
  move(at: PointerOffset): void {
    const { held } = this;
    if (!held) return;
    held.at = at;
    held.preview?.moveBy({ x: at.x - held.grabbed.x, y: at.y - held.grabbed.y });
    this.look();
  }

  private look(): void {
    const { held } = this;
    if (!held) return;
    const next = this.group()?.listAt(held.at) ?? held.host;
    if (next !== held.host) this.changeHost(held, next);
    this.setSlot(held, held.host.slotFor(held));
    this.scroll.update(held.at, document.elementFromPoint(held.at.x, held.at.y));
  }

  // With the keyboard

  onKey(key: ItemKey, element: HTMLElement, e: KeyboardEvent): void {
    if (e.key !== " " || e.target !== element || e.defaultPrevented || e.repeat || this.held) return;
    e.preventDefault();
    const signal = this.holdStill(key, e);
    // A button would take the end of a key press as a click.
    element.addEventListener("keyup", (up) => up.key === " " && up.preventDefault(), { signal });
    element.addEventListener("blur", () => { if (!this.committing) this.cancel(); }, { signal });
  }

  /**
   * Without dragging: one press on the handle picks the item up, and the next one on another item puts it in that place.
   * Anywhere else puts it back. Screen readers press as well, instead of passing the space bar on. The keys work too.
   */
  onPress(key: ItemKey): void {
    if (this.held) return;
    const signal = this.holdStill(key);
    window.addEventListener("click", (e) => {
      const { held } = this;
      const place = held && this.placeOf(e.target as Node);
      if (!place) return this.cancel();
      e.preventDefault();
      e.stopImmediatePropagation();
      if (place.list !== held.host) this.changeHost(held, place.list);
      this.setSlot(held, place.index, true);
      this.drop();
    }, { signal, capture: true });
  }
  private placeOf(target: Node): { list: ReorderController<T>; index: number } | undefined {
    for (const list of this.group()?.all ?? [this]) {
      if (!list.container.current?.contains(target)) continue;
      const item = [...list.elements].find(([, element]) => element.contains(target));
      if (item) return { list, index: list.indexOf(item[0]) };
      if (list !== this) return { list, index: list.count };
    }
    return undefined;
  }

  /** Until the signal ends, the keys move it. `by` is the key that picked it up. */
  private holdStill(key: ItemKey, by?: KeyboardEvent): AbortSignal {
    this.keyboard = new AbortController();
    const { signal } = this.keyboard;
    const held = this.hold(key, { x: 0, y: 0 });
    if (!held) {
      this.keyboard.abort();
      return signal;
    }
    held.element.setAttribute(HELD, "keyboard");
    window.addEventListener("keydown", (next) => next !== by && this.onHeldKey(next), { signal, capture: true });
    return signal;
  }

  private onHeldKey(e: KeyboardEvent): void {
    const { held } = this;
    if (!held) return;
    const arrow = ARROWS[e.key];
    const isEnd = e.key === "Home" || e.key === "End";
    if (!arrow && !isEnd && ![" ", "Enter", "Escape"].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") return this.cancel();
    if (!arrow && !isEnd) return e.repeat ? undefined : this.drop();
    const { host } = held;
    const last = host.count - (host === this ? 1 : 0);
    const step = arrow ? host.stepFor(arrow) : 0;
    if (arrow && !step) {
      const next = this.group()?.listBeside(host, arrow);
      if (!next) return;
      this.changeHost(held, next);
      this.setSlot(held, Math.min(held.slot, next === this ? this.count - 1 : next.count), true);
    } else {
      const slot = isEnd ? (e.key === "Home" ? 0 : last) : Math.min(last, Math.max(0, held.slot + step));
      if (slot === held.slot) return;
      this.setSlot(held, slot);
    }
    (held.host === this ? held.element : held.host.guestRef.current)?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    this.say("moved", held);
  }

  /** How many places an arrow key goes in this list. 0 when it points out of the list. */
  private stepFor(arrow: ArrowDirection): number {
    const { layout } = this.source.value;
    const container = this.container.current;
    if (arrow === "up" || arrow === "down") {
      if (layout === "row") return 0;
      const step = layout === "grid" ? columnsOf(this.cells().map((cell) => this.boundsInLayout(cell))) : 1;
      return arrow === "up" ? -step : step;
    }
    if (layout === "column" || !container) return 0;
    return (arrow === "left") === (getComputedStyle(container).direction === "rtl") ? 1 : -1;
  }

  // Holding, moving, letting go

  private hold(key: ItemKey, at: PointerOffset): Held<T> | null {
    const [from, element] = [this.indexOf(key), this.elements.get(key)];
    if (this.held || from < 0 || !element) return null;
    for (const cell of this.elements.values()) this.animators.get(cell)?.cancel();
    const item = this.source.value.items[from];
    const size = { width: element.offsetWidth, height: element.offsetHeight };
    this.held = { item, key, element, from, host: this, slot: from, size, preview: null, grabbed: at, at, changedAt: at };
    this.heldKey.value = key;
    this.source.value.onDragStarted?.(item);
    this.say("pickedUp", this.held);
    return this.held;
  }

  private setSlot(held: Held<T>, slot: number, always = false): void {
    if (slot === held.slot && !always) return;
    held.slot = slot;
    held.changedAt = held.at;
    held.host.arrange(held);
  }

  private changeHost(held: Held<T>, next: ReorderController<T>): void {
    const kind = held.preview ? "pointer" : "keyboard";
    held.host.glideAfter(() => held.host.release(held));
    held.host = next;
    held.changedAt = { x: Infinity, y: Infinity };
    next.glideAfter(() => {
      // It keeps the focus and the pointer while it is shown elsewhere, so it only gives up its room.
      if (next === this) held.element.setAttribute(HELD, kind);
      else {
        held.element.setAttribute(HELD, "away");
        next.guest.value = held.size;
        flushSync();
      }
      held.slot = next.slotFor(held);
      next.setPlaces(next === this ? placesAfterMove(this.count, held.from, held.slot) : placesAround(next.count, held.slot));
    }, held.element);
    held.changedAt = held.at;
  }

  private release(held: Held<T>): void {
    this.setPlaces(null);
    if (this.held !== held) this.guest.value = null;
    else held.element.setAttribute(HELD, "away");
    flushSync();
  }

  /** Shows the items around the held one. */
  private arrange(held: Held<T>): void {
    const isOwn = this.held === held;
    this.glideAfter(() => this.setPlaces(isOwn ? placesAfterMove(this.count, held.from, held.slot) : placesAround(this.count, held.slot)),
      held.preview ? held.element : undefined);
  }

  drop(): void { this.finish(true); }
  cancel(): void { this.finish(false); }

  private finish(isDropped: boolean): void {
    const { held } = this;
    if (!held) return;
    const { host, from, item, key, element, preview } = held;
    const slot = Math.min(held.slot, host === this ? this.count - 1 : host.count);
    const words = isDropped ? "dropped" : "cancelled";
    const text = this.wordsFor(words, held);
    const focused = document.activeElement as HTMLElement | null;
    const hadFocus = element.contains(focused);
    this.scroll.stop();
    this.keyboard?.abort();
    this.keyboard = null;
    this.committing = true;
    glideAll(host === this ? [this] : [this, host], () => {
      this.held = null;
      this.heldKey.value = null;
      element.removeAttribute(HELD);
      this.setPlaces(null);
      if (host !== this) {
        host.guest.value = null;
        host.setPlaces(null);
      }
      if (isDropped && host !== this) this.group()?.transfer({ item, from: { list: this, index: from }, to: { list: host, index: slot } });
      else if (isDropped && slot !== from) this.source.value.onMove(from, slot);
      flushSync();
    }, preview ? [element, key] : []);
    this.committing = false;

    const shown = (isDropped ? host.elements.get(key) : undefined) ?? this.elements.get(key);
    // Moving an element on the page takes its focus away.
    if (hadFocus && shown) (shown === element && focused?.isConnected ? focused : shown.querySelector<HTMLElement>("[data-k-handle]") ?? shown).focus({ preventScroll: true });
    if (preview) {
      shown?.setAttribute(HELD, "pointer");
      preview.settle(shown ? boundsOf(shown) : null, () => {
        // It can have been picked up again on its way.
        if (this.heldKey.value !== key && host.heldKey.value !== key) shown?.removeAttribute(HELD);
      });
    }
    if (shown ?? this.container.current) announce((shown ?? this.container.current)!, text);
    this.source.value.onDragStopped?.(item);
  }

  /** For buttons and menus of the app: "Move up", "Move to the start". */
  moveTo(key: ItemKey, index: number): void {
    const from = this.indexOf(key);
    const to = Math.min(this.count - 1, Math.max(0, index));
    if (from < 0 || from === to || this.held) return;
    const focused = document.activeElement as HTMLElement | null;
    this.glideAfter(() => {
      this.source.value.onMove(from, to);
      flushSync();
    });
    if (focused?.isConnected && focused !== document.activeElement) focused.focus({ preventScroll: true });
  }

  // Places

  private indexOf(key: ItemKey): number {
    const { items, itemKey } = this.source.value;
    return items.findIndex((item) => itemKey(item) === key);
  }
  /** The elements in the order of the list, with the room for a guest last. */
  private cells(): HTMLElement[] {
    const { items, itemKey } = this.source.value;
    const own = items.flatMap((item) => this.elements.get(itemKey(item)) ?? []);
    return this.guest.value && this.guestRef.current ? [...own, this.guestRef.current] : own;
  }
  private setPlaces(places: number[] | null): void {
    this.cells().forEach((cell, i) => {
      if (places?.[i] !== undefined) cell.style.setProperty("order", String(places[i]));
      else cell.style.removeProperty("order");
    });
  }

  /** Without the animations that are running. */
  private boundsInLayout(cell: HTMLElement): Bounds {
    const container = this.container.current!;
    const { left, top } = container.getBoundingClientRect();
    return {
      x: left + container.clientLeft + cell.offsetLeft - container.scrollLeft, y: top + container.clientTop + cell.offsetTop - container.scrollTop,
      width: cell.offsetWidth, height: cell.offsetHeight,
    };
  }

  private slotFor(held: Held<T>): number {
    const container = this.container.current;
    if (!container) return held.slot;
    const { layout } = this.source.value;
    const isOwn = held.host === this && this.held === held;
    const cells = this.cells();
    if (layout === "grid") {
      const moved = Math.hypot(held.at.x - held.changedAt.x, held.at.y - held.changedAt.y);
      if (moved < GRID_REST) return held.slot;
      const shown = cells.map((cell, i) => ({ bounds: this.boundsInLayout(cell), place: Number(cell.style.order || i) })).sort((a, b) => a.place - b.place);
      return Math.max(0, nearestCell(shown.map((cell) => cell.bounds), held.at));
    }
    const others = cells.filter((cell) => cell !== held.element && cell !== this.guestRef.current);
    const style = getComputedStyle(container);
    const box = container.getBoundingClientRect();
    const at = held.preview?.bounds ?? boundsOf(isOwn ? held.element : container);
    const number = (value: string) => parseFloat(value) || 0;
    if (layout === "column") {
      const start = at.y - (box.top + container.clientTop + number(style.paddingTop) - container.scrollTop);
      return nearestSlot(others.map((cell) => cell.offsetHeight), number(style.rowGap), start);
    }
    const start = style.direction === "rtl"
      ? box.right - number(style.borderRightWidth) - number(style.paddingRight) - container.scrollLeft - at.x - at.width
      : at.x - (box.left + container.clientLeft + number(style.paddingLeft) - container.scrollLeft);
    return nearestSlot(others.map((cell) => cell.offsetWidth), number(style.columnGap), start);
  }

  private glideAfter(change: () => void, except?: HTMLElement): void {
    glideAll([this as ReorderController<T>], change, except ? [except] : []);
  }

  /** Internal, for glideAll(). */
  measure(): Map<HTMLElement, Bounds> {
    const before = new Map(this.cells().map((cell) => [cell, boundsOf(cell)]));
    for (const cell of before.keys()) this.animators.get(cell)?.cancel();
    return before;
  }
  /** Internal, for glideAll(). */
  prepareGlide(before: Map<HTMLElement, Bounds>, except: readonly unknown[]): (() => void)[] {
    return this.cells().flatMap((cell) => {
      const from = before.get(cell);
      if (!from || except.includes(cell) || cell.getAttribute(HELD) === "away") return [];
      const shift = { ...shiftBetween(from, boundsOf(cell)), scaleX: 1, scaleY: 1 };
      let animator = this.animators.get(cell);
      if (!animator) this.animators.set(cell, (animator = new ShiftAnimator(cell)));
      return [() => animator.play(shift, glide)];
    });
  }

  // Announcements

  private wordsFor(kind: "pickedUp" | "moved" | "dropped" | "cancelled", held: Held<T>): string | undefined {
    const { labels } = this.source.value;
    if (kind === "cancelled") return labels?.cancelled?.(held.item);
    const count = held.host.count + (held.host === this ? 0 : 1);
    return kind === "pickedUp" ? labels?.pickedUp?.(held.item, held.slot + 1, count) : labels?.[kind]?.(held.item, held.slot + 1, count, held.host.label);
  }
  private say(kind: "pickedUp" | "moved", held: Held<T>): void {
    announce(held.element, this.wordsFor(kind, held));
  }
}

/** Runs `change`, and lets every item glide from where it was seen last to its new place. */
const glideAll = <T>(lists: readonly ReorderController<T>[], change: () => void, except: readonly unknown[]): void => {
  const before = lists.map((list) => list.measure());
  change();
  const moves = lists.flatMap((list, i) => list.prepareGlide(before[i], except));
  for (const move of moves) move();
};
