import { swallowNextClick } from "../../style/modifier/pointer-input.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { Point } from "./popup-anchor.ts";

/** Where the menu of the browser stays: it knows spelling and pasting, opens links in a new tab, and saves pictures. */
export type NativeMenuPlace = "fields" | "links" | "images";

const values = new WeakMap<Element, () => unknown>();
/**
 * Says what an element stands for, so one BasicContextMenu or ContextMenuArea around a whole list knows which row was meant:
 *
 *   MessageRow({ modifier: contextMenuItem(message) });
 */
export const contextMenuItem = <T>(item: T): ModifierChain => Modifier.attach<T>({
  name: "contextMenuItem", value: item,
  setup: (el, read) => {
    values.set(el, read);
    return () => values.delete(el);
  },
});

/** The nearest element with an item, from `from` up to the area. */
export const itemAround = (from: Element, area: Element): { element: HTMLElement; item: unknown } | null => {
  for (let at: Element | null = from; at && at !== area.parentElement; at = at.parentElement) {
    const read = values.get(at);
    if (read) return { element: at as HTMLElement, item: read() };
  }
  return null;
};

export interface ContextMenuTrigger {
  allowNative: readonly NativeMenuPlace[];
  /** false when this place has no menu, so the area around it gets its turn. */
  canOpen: (target: HTMLElement) => boolean;
  onOpen: (target: HTMLElement, at: Point) => void;
}

const LONG_PRESS = 500;
const SLOP = 10;

const WITHOUT_TEXT = new Set(["button", "submit", "reset", "checkbox", "radio", "range", "image", "file", "color"]);
const isTextField = (target: Element): boolean =>
  target instanceof HTMLInputElement ? !WITHOUT_TEXT.has(target.type) : target instanceof HTMLTextAreaElement || (target as HTMLElement).isContentEditable;
const isNative = (target: Element, places: readonly NativeMenuPlace[]): boolean =>
  places.some((place) => (place === "fields" ? isTextField(target) : target.closest(place === "links" ? "a[href]" : "img,picture,video,canvas")));

/** At the start of what has the focus, and not in the middle of something large. */
const placeAt = (el: Element): Point => {
  // The page can still be on its way to it, when the focus has just come here.
  el.scrollIntoView({ block: "nearest", behavior: "instant" });
  const box = el.getBoundingClientRect();
  const { clientHeight, clientWidth } = document.documentElement;
  const [top, bottom] = [Math.max(box.top, 0), Math.min(box.bottom, clientHeight)];
  const inset = Math.min(16, box.width / 2);
  const x = getComputedStyle(el).direction === "rtl" ? box.right - inset : box.left + inset;
  return { x: Math.max(0, Math.min(clientWidth - 1, x)), y: Math.max(top, Math.min(bottom - 1, top + 48)) };
};

/** Presses that a menu inside of this area has answered already. */
const answered = new WeakSet<Event>();

const start = (area: HTMLElement, read: () => ContextMenuTrigger): (() => void) => {
  const controller = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(type: K, run: (e: HTMLElementEventMap[K]) => void) => area.addEventListener(type, run, { signal: controller.signal });
  let timer = 0;
  let down: Point | null = null;
  /** The finger that opened the menu is still on the screen. */
  let isHeld = false;

  /** Its own menu is inside the area as well. */
  const targetOf = (e: Event): HTMLElement | null => {
    const target = e.target as HTMLElement;
    const { allowNative, canOpen } = read();
    return target.closest("[role=menu]") || isNative(target, allowNative) || !canOpen(target) ? null : target;
  };
  const cancel = () => {
    clearTimeout(timer);
    down = null;
  };

  on("contextmenu", (e) => {
    // A right click with Shift is the way to the menu of the browser, as in Firefox.
    if (e.defaultPrevented || (e.shiftKey && e.button === 2)) return;
    const target = targetOf(e);
    if (!target) return cancel();
    // Android sends this for the same press that the timer is counting.
    if (isHeld) return e.preventDefault();
    const at = e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : placeAt(target);
    e.preventDefault();
    isHeld = down !== null;
    cancel();
    read().onOpen(target, at);
  });
  on("keydown", (e) => {
    if (e.defaultPrevented || e.isComposing || !(e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey))) return;
    const target = targetOf(e);
    if (!target) return;
    e.preventDefault();
    read().onOpen(target, placeAt(target));
  });

  // iPhones have no event for a long press. The page still scrolls: the browser then takes the finger away with pointercancel.
  on("pointerdown", (e) => {
    cancel();
    isHeld = false;
    if (e.pointerType === "mouse" || !e.isPrimary || answered.has(e)) return;
    const target = targetOf(e);
    if (!target) return;
    answered.add(e);
    const at = (down = { x: e.clientX, y: e.clientY });
    timer = window.setTimeout(() => {
      down = null;
      isHeld = target.isConnected;
      if (isHeld) read().onOpen(target, at);
    }, LONG_PRESS);
  });
  on("pointermove", (e) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > SLOP) cancel();
  });
  on("pointerup", () => {
    cancel();
    if (isHeld) swallowNextClick();
    isHeld = false;
  });
  on("pointercancel", () => {
    cancel();
    isHeld = false;
  });
  return () => {
    clearTimeout(timer);
    controller.abort();
  };
};

/** Right click, long press, the menu key, Shift+F10, and Ctrl+click on a Mac. */
export const contextMenuTrigger = (trigger: ContextMenuTrigger): ModifierChain => Modifier.attach({ name: "contextMenu", value: trigger, setup: start });
