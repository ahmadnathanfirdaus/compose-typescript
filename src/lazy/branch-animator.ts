import { cssTimingOf, supportedEasing } from "../animation/css-timing.ts";
import { canMove, specFor, type ElementAnimationSpec } from "../animation/element-spec.ts";
import type { LazyItems } from "./lazy-items.ts";
import type { LazySlot } from "./lazy-slots.ts";
import type { ListAnimator } from "./list-animator.ts";
import type { LazyItemKey } from "./types.ts";

/** A row that people could see, where it was on the screen. */
interface Seen {
  key: LazyItemKey;
  element: HTMLElement;
  rect: DOMRect;
  /** px at its end that were cut off, because the branch was still moving. */
  cut: number;
}
interface Before {
  items: LazyItems;
  /** In the order of the list, also those that were on their way out. */
  rows: Seen[];
  /** Where the screen, or the box around the list, ends. */
  view: { top: number; bottom: number };
  height: number;
}
/** Where a row starts, and how much of its end is cut off then. It ends in its place, with nothing cut off. */
interface Move { by?: readonly [from: number, to: number]; cut?: readonly [from: number, to: number] }

const cutOf = (element: HTMLElement): number => {
  const [, bottom] = /^inset\(\S+ \S+ (-?[\d.]+)px/.exec(getComputedStyle(element).clipPath) ?? [];
  return Math.max(0, Number(bottom) || 0);
};
/** px that stay open around a row, for outlines. */
const OUTLINE = 8;
/**
 * The end of a branch passes one row after the other, so each one is cut off during its own part of the time. The same movement
 * could be written with numbers below 0 and beyond the height of the row, but Chromium changes those to the nearest that make
 * sense, and then every row is cut off at the same time.
 */
const cutFrames = ([from, to]: readonly [number, number], height: number): (Keyframe & { offset: number })[] => {
  const within = (cut: number) => Math.min(height, Math.max(-OUTLINE, cut));
  const passes = [-OUTLINE, height].map((cut) => (cut - from) / (to - from)).filter((offset) => offset > 0 && offset < 1);
  return [0, ...passes.sort((a, b) => a - b), 1].map((offset) => ({ offset, clipPath: `inset(-${OUTLINE}px -${OUTLINE}px ${within(from + (to - from) * offset)}px -${OUTLINE}px)` }));
};
const visibleEnd = ({ rect, cut }: Seen): number => rect.bottom - cut;

/** The part of the list that is on the screen, inside of everything that scrolls or cuts off. */
const viewOf = (list: HTMLElement): Before["view"] => {
  const view = { top: 0, bottom: window.innerHeight };
  for (let at = list.parentElement; at && at !== document.body; at = at.parentElement) {
    if (!/auto|scroll|hidden|clip/.test(getComputedStyle(at).overflowY)) continue;
    const { top, bottom } = at.getBoundingClientRect();
    [view.top, view.bottom] = [Math.max(view.top, top), Math.min(view.bottom, bottom)];
  }
  return view;
};

/**
 * Rows that slide out from under the one above them, and back. Each row is an element of the list itself, so there is nothing around
 * a branch that could grow. Instead, the rows below start where they were, and the new ones are cut off where those begin.
 *
 * Only rows on the screen take part. A branch that reaches past the end of it moves as if it ended there, so a thousand rows take
 * as long as ten.
 */
export class BranchAnimator implements ListAnimator {
  private before: Before | null = null;
  private running: Animation[] = [];
  /** Rows that are no longer on the page by themselves, and are shown until they are gone. With the row that was above them. */
  private leaving = new Map<LazyItemKey, { element: HTMLElement; above: LazyItemKey | undefined }>();
  private held: HTMLElement | null = null;

  constructor(private readonly spec: () => ElementAnimationSpec | null | undefined) {}

  capture(slots: readonly LazySlot[], items: LazyItems): void {
    // A second change before the first is on the page still starts from what people see.
    if (this.before || !canMove(this.spec())) return;
    const list = slots.find((slot) => slot.element.current?.isConnected)?.element.current!.parentElement;
    if (!list || !list.getClientRects().length) return;
    // Safari goes on moving between two questions about where things are.
    const time = this.running[0]?.currentTime ?? null;
    for (const animation of this.running) {
      animation.pause();
      animation.currentTime = time;
    }
    const view = viewOf(list);
    const rows: Seen[] = [];
    const note = (key: LazyItemKey, element: HTMLElement | null, at = rows.length) => {
      if (!element?.isConnected) return;
      const rect = element.getBoundingClientRect();
      if (rect.bottom > view.top && rect.top < view.bottom) rows.splice(at, 0, { key, element, rect, cut: this.running.length ? cutOf(element) : 0 });
    };
    for (const slot of slots) note(slot.key, slot.element.current);
    // Not by where they are on the screen: rows that move lie over others that are cut off.
    for (const [key, { element, above }] of this.leaving) if (!rows.some((row) => row.key === key)) note(key, element, rows.findIndex((row) => row.key === above) + 1);
    this.before = { items, rows, view, height: list.getBoundingClientRect().height };
  }

  /** The page must not become shorter before the rows have moved, or the browser changes where it is scrolled to. */
  hold(list: HTMLElement): void {
    if (!this.before) return;
    this.finish();
    this.held = list;
    list.style.setProperty("min-height", `${this.before.height}px`);
  }

  /** Puts everything in its place at once, for somebody who goes on to another row. */
  finish(): void {
    for (const animation of this.running) animation.cancel();
    for (const { element } of this.leaving.values()) element.remove();
    this.running = [];
    this.leaving.clear();
  }

  play(slots: readonly LazySlot[], items: LazyItems, list: HTMLElement): void {
    const { before } = this;
    this.before = null;
    if (!before) return;
    if (isOpenedOrClosed(slots, before.items, items)) this.move(before, slots, items, list);
    this.held?.style.removeProperty("min-height");
    this.held = null;
  }

  private move({ items: old, rows, view, height }: Before, slots: readonly LazySlot[], items: LazyItems, list: HTMLElement): void {
    const { duration, delay, easing } = cssTimingOf(specFor(list, this.spec()));
    if (!duration) return;
    const seen = new Map(rows.map((row) => [row.key, row]));
    const isKept = (key: LazyItemKey) => old.placeOf(key) !== undefined;
    const moves = new Map<HTMLElement, Move>();
    const firstPlace = Math.min(...rows.flatMap(({ key }) => old.placeOf(key) ?? []));

    // What is on the screen now, from top to bottom.
    const now = new Map<LazyItemKey, DOMRect>();
    /** How far below its place a row starts. The same for all of them until the next branch that changed. */
    let shift = 0;
    let end: number | null = null;
    let opened: { top: number; shown: number; rows: { element: HTMLElement; rect: DOMRect }[] } | null = null;
    const close = (bottom: number) => {
      if (!opened) return;
      const { top, shown } = opened;
      const visible = Math.max(shown, Math.min(bottom, view.bottom) - top);
      for (const { element, rect } of opened.rows) {
        const from = rect.bottom - top - shown;
        moves.set(element, { ...moves.get(element), ...(from > 0 && { cut: [from, rect.bottom - top - visible] }) });
      }
      opened = null;
    };
    for (const { key, element: { current: element } } of slots) {
      if (!element?.isConnected) continue;
      const rect = element.getBoundingClientRect();
      if (rect.bottom <= view.top) continue;
      if (rect.top >= view.bottom) {
        close(rect.top);
        break;
      }
      now.set(key, rect);
      const was = seen.get(key);
      if (isKept(key)) {
        close(rect.top);
        if (was) shift = was.rect.top - rect.top;
        // It was past the end of the screen, and comes from there.
        else if (old.placeOf(key)! > firstPlace) shift = Math.max(shift, view.bottom - rect.top);
      } else {
        opened ??= { top: end ?? rect.top, shown: 0, rows: [] };
        // It was still closing, so this much of the branch can be seen already.
        if (was) opened.shown = Math.max(opened.shown, visibleEnd(was) - opened.top - shift);
        opened.rows.push({ element, rect });
      }
      if (Math.abs(shift) >= 0.5) moves.set(element, { by: [shift, 0] });
      end = rect.bottom;
    }
    close(end ?? 0);

    // Rows that were pushed off the screen.
    const lastKey = [...now.keys()].at(-1);
    const lastPlace = lastKey === undefined ? Infinity : items.placeOf(lastKey)!;
    const pushed = rows.filter(({ key }) => isKept(key) && (items.placeOf(key) ?? -1) > lastPlace);
    const way = pushed.length ? view.bottom - pushed[0].rect.top : 0;
    const onPage = new Map(slots.map((slot) => [slot.key, slot.element.current]));
    const at = list.getBoundingClientRect();
    const showAgain = ({ key, element, rect }: Seen, move: Move) => {
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
      Object.assign(element.style, {
        position: "absolute", margin: "0", top: `${rect.top - at.top - list.clientTop}px`, left: `${rect.left - at.left - list.clientLeft}px`, width: `${rect.width}px`,
      });
      list.append(element);
      this.leaving.set(key, { element, above: rows[rows.findIndex((row) => row.key === key) - 1]?.key });
      moves.set(element, move);
    };
    for (const row of pushed) {
      const element = onPage.get(row.key);
      if (element?.isConnected) {
        const from = row.rect.top - element.getBoundingClientRect().top;
        moves.set(element, { by: [from, from + Math.min(-from, way)] });
      } else showAgain(row, { by: [0, way] });
    }

    // Rows of branches that closed. They go back under the last row above them that stays.
    let above: Seen | null = null;
    let closed: Seen[] = [];
    const leave = () => {
      if (!closed.length) return;
      const top = above ? above.rect.bottom : closed[0].rect.top;
      const by = above ? (now.get(above.key)?.top ?? above.rect.top) - above.rect.top : 0;
      const shown = Math.min(view.bottom, Math.max(...closed.map(visibleEnd)));
      for (const row of closed) showAgain(row, { by: [0, by], cut: [row.rect.bottom - shown, row.rect.bottom - top] });
      closed = [];
    };
    for (const row of rows) {
      if (items.placeOf(row.key) === undefined) closed.push(row);
      else {
        leave();
        above = row;
      }
    }
    leave();

    // Before anything moves.
    const next = this.naturalHeight(slots, list, at);
    const options: KeyframeAnimationOptions = { duration, delay, easing: supportedEasing(easing), fill: "both" };
    const animations = [...moves].filter(([, { by, cut }]) => by || cut).map(([element, { by, cut }]) => element.animate([
      ...(by ? by.map((px, offset) => ({ offset, translate: `0px ${px}px` })) : []),
      ...(cut ? cutFrames(cut, element.getBoundingClientRect().height) : []),
    ].sort((a, b) => a.offset - b.offset), options));
    // What comes after the list on the page moves along with its end.
    const room = Math.max(0, view.bottom - at.top);
    if (Math.abs(next - height) >= 0.5 && Math.min(next, height) < room) {
      const frames = next > height ? [height, Math.min(next, Math.max(height, room))] : [Math.min(height, Math.max(next, room)), next];
      animations.push(list.animate(frames.map((px) => ({ height: `${px}px`, boxSizing: "border-box" })), options));
    }
    this.running = animations;
    // cancel() rejects this, and that is no error.
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => { if (this.running === animations) this.finish(); });
  }

  /** Of the list, which is held at another height at the moment. */
  private naturalHeight(slots: readonly LazySlot[], list: HTMLElement, at: DOMRect): number {
    const last = slots.findLast((slot) => slot.element.current?.isConnected)?.element.current;
    const style = getComputedStyle(list);
    const below = (parseFloat(style.paddingBottom) || 0) + (parseFloat(style.borderBottomWidth) || 0);
    return last ? last.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(last).marginBottom) || 0) + below - at.top : below;
  }
}

/** Some rows came or went, and the others are in the same order. Anything else, such as rows that were moved, is there at once. */
const isOpenedOrClosed = (slots: readonly LazySlot[], before: LazyItems, after: LazyItems): boolean => {
  let last = -1;
  for (const { key } of slots) {
    const place = before.placeOf(key);
    if (place === undefined) continue;
    if (place < last) return false;
    last = place;
  }
  if (before.count !== after.count) return true;
  for (let place = 0; place < after.count; place++) if (before.keyAt(place) !== after.keyAt(place)) return true;
  return false;
};
