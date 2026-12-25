import { Modifier, type ModifierChain } from "../modifier.ts";
import type { PointerOffset } from "./pointer-input.ts";
import { VelocityTracker } from "./velocity-tracker.ts";

/** "other" is everything without a finger or wheel: the keyboard, the scrollbar, and scrolling from code. */
export type NestedScrollSource = "wheel" | "touch" | "fling" | "other";

/**
 * Directions are as in Compose: positive when the content moves down or right, so scrolling toward the start.
 * Return how much you used, or nothing.
 */
export interface NestedScrollConnection {
  /** Before the inner element scrolls. What you use is not scrolled. */
  onPreScroll?: (available: PointerOffset, source: NestedScrollSource) => PointerOffset | void;
  /** After it: `consumed` is what it scrolled, `available` what was left because it reached its end. */
  onPostScroll?: (consumed: PointerOffset, available: PointerOffset, source: NestedScrollSource) => PointerOffset | void;
}

const ZERO: PointerOffset = { x: 0, y: 0 };
const moves = (p: PointerOffset) => Math.abs(p.x) > 0.01 || Math.abs(p.y) > 0.01;

/** The part of `d` that this element can scroll. */
const roomFor = (el: Element, d: PointerOffset): PointerOffset => {
  const [maxX, maxY] = [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight];
  const rtl = maxX > 0 && getComputedStyle(el).direction === "rtl";
  const part = (at: number, delta: number, from: number, to: number) => (to > from ? at - Math.min(to, Math.max(from, at - delta)) : 0);
  return { x: part(el.scrollLeft, d.x, rtl ? -maxX : 0, rtl ? 0 : maxX), y: part(el.scrollTop, d.y, 0, maxY) };
};

const scrolls = (el: Element, d: PointerOffset): boolean => {
  const { overflowX, overflowY } = getComputedStyle(el);
  const can = (overflow: string) => overflow === "auto" || overflow === "scroll";
  return (d.y !== 0 && can(overflowY) && el.scrollHeight > el.clientHeight) || (d.x !== 0 && can(overflowX) && el.scrollWidth > el.clientWidth);
};

/**
 * Sees scrolling of the elements inside before and after it happens, e.g. for a bar that folds away first.
 *
 * What browsers allow:
 * - Wheel and trackpad: everything, for every step.
 * - Touch: the choice is made at the first movement. If onPreScroll uses part of it, this modifier scrolls for the rest
 *   of that gesture, throw included. If not, the browser scrolls by itself, and only onPostScroll is told about it.
 * - Keyboard, scrollbar, and code: only onPostScroll, afterwards.
 * - With several connections around one element, the inner one that uses something hides it from the outer ones.
 * Listening to the wheel makes scrolling here wait for this code, so keep it short.
 */
export const nestedScroll = (connection: NestedScrollConnection): ModifierChain =>
  Modifier.attach({ name: "nestedScroll+", value: connection, setup: startNestedScroll });

const startNestedScroll = (el: HTMLElement, read: () => NestedScrollConnection): (() => void) => {
  const controller = new AbortController();
  const { signal } = controller;
  const positions = new WeakMap<Element, PointerOffset>();
  let source: NestedScrollSource = "other";
  let sourceTimer = 0;
  /** The page is around this element, so its scrolling only counts when it started in here. */
  let page = false;

  const from = (next: NestedScrollSource) => {
    source = next;
    clearTimeout(sourceTimer);
    sourceTimer = window.setTimeout(() => (source = "other"), 200);
  };

  const scrollerOf = (target: EventTarget | null, d: PointerOffset): Element | null => {
    let stuck: Element | null = null;
    let found: Element | null = null;
    for (let x = target as Element | null; x && !found; x = x === el ? null : x.parentElement) {
      if (!scrolls(x, d)) continue;
      stuck ??= x;
      if (moves(roomFor(x, d))) found = x;
    }
    const root = document.scrollingElement;
    if (!found && root && moves(roomFor(root, d))) found = root;
    const scroller = found ?? stuck ?? root;
    page = scroller === root;
    if (scroller) positions.set(scroller, { x: scroller.scrollLeft, y: scroller.scrollTop });
    return scroller;
  };

  /** Offers a movement to the connection. True when the browser must not scroll by itself. */
  const dispatch = (available: PointerOffset, scroller: Element | null, kind: NestedScrollSource, own: boolean): { own: boolean; moved: boolean } => {
    from(kind);
    const pre = read().onPreScroll?.(available, kind) ?? ZERO;
    const rest = { x: available.x - pre.x, y: available.y - pre.y };
    const scrolled = scroller ? roomFor(scroller, rest) : ZERO;
    const left = { x: rest.x - scrolled.x, y: rest.y - scrolled.y };
    const post = moves(left) ? read().onPostScroll?.(ZERO, left, kind) ?? ZERO : ZERO;
    const mine = own || moves(pre) || moves(post);
    // The scroll event that follows reports what was really scrolled.
    if (mine && scroller && moves(scrolled)) scroller.scrollBy({ left: -scrolled.x, top: -scrolled.y, behavior: "instant" });
    return { own: mine, moved: moves(pre) || moves(scrolled) || moves(post) };
  };

  el.addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.defaultPrevented) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1;
    // Browsers scroll sideways with shift, but not all of them say so in the event.
    const sideways = e.shiftKey && !e.deltaX;
    const d = sideways ? { x: -e.deltaY * unit, y: 0 } : { x: -e.deltaX * unit, y: -e.deltaY * unit };
    if (moves(d) && dispatch(d, scrollerOf(e.target, d), "wheel", false).own) e.preventDefault();
  }, { signal, passive: false });

  window.addEventListener("scroll", (e) => {
    const target = e.target === document ? document.scrollingElement : (e.target as Element);
    if (!target || !(target === document.scrollingElement ? page : el.contains(target))) return;
    const now = { x: target.scrollLeft, y: target.scrollTop };
    const before = positions.get(target);
    positions.set(target, now);
    const consumed = before ? { x: before.x - now.x, y: before.y - now.y } : ZERO;
    if (moves(consumed)) read().onPostScroll?.(consumed, ZERO, source);
  }, { signal, capture: true, passive: true });

  let touch: { last: PointerOffset; own?: boolean; scroller?: Element | null; tracker: VelocityTracker } | undefined;
  let frame = 0;
  const pointOf = (e: TouchEvent) => ({ x: e.touches[0].clientX, y: e.touches[0].clientY });

  el.addEventListener("touchstart", (e) => {
    cancelAnimationFrame(frame);
    touch = e.touches.length === 1 ? { last: pointOf(e), tracker: new VelocityTracker() } : undefined;
  }, { signal, passive: true });
  el.addEventListener("touchmove", (e) => {
    if (!touch || e.touches.length !== 1 || (touch.own === undefined && e.defaultPrevented)) return;
    const at = pointOf(e);
    const d = { x: at.x - touch.last.x, y: at.y - touch.last.y };
    touch.last = at;
    touch.tracker.add(e.timeStamp, at);
    if (touch.own === false) return from("touch");
    if (!moves(d)) return;
    if (touch.own === undefined) touch.scroller = scrollerOf(e.target, d);
    // Once the browser scrolls, it can no longer be stopped.
    touch.own = e.cancelable && dispatch(d, touch.scroller!, "touch", touch.own ?? false).own;
    if (touch.own) e.preventDefault();
  }, { signal, passive: false });
  const onTouchEnd = (e: TouchEvent) => {
    const ended = touch;
    touch = undefined;
    if (!ended?.own || e.type === "touchcancel" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const v = ended.tracker.velocity(e.timeStamp);
    let last = performance.now();
    const step = (now: number) => {
      const elapsed = Math.max(0, now - last);
      last = now;
      const d = { x: (v.x * elapsed) / 1000, y: (v.y * elapsed) / 1000 };
      const slower = Math.exp(-elapsed / 325);
      v.x *= slower;
      v.y *= slower;
      const going = !moves(d) || dispatch(d, ended.scroller!, "fling", true).moved;
      if (going && Math.hypot(v.x, v.y) > 20) frame = requestAnimationFrame(step);
    };
    if (Math.hypot(v.x, v.y) > 50) frame = requestAnimationFrame(step);
  };
  el.addEventListener("touchend", onTouchEnd, { signal });
  el.addEventListener("touchcancel", onTouchEnd, { signal });

  return () => {
    controller.abort();
    cancelAnimationFrame(frame);
    clearTimeout(sourceTimer);
  };
};
