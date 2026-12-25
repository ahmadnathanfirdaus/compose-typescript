import { Modifier, type ModifierChain } from "../modifier.ts";
import type { LayoutSize } from "./bounds.ts";

export interface PointerOffset {
  x: number;
  y: number;
}

/** What a pointerInput() block works with. Everything added through it stops together with the modifier. */
export interface PointerInputScope {
  readonly element: HTMLElement;
  readonly size: LayoutSize;
  /** Aborted when the modifier goes away or its key changes. */
  readonly signal: AbortSignal;
  on<K extends keyof HTMLElementEventMap>(type: K, handler: (event: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions): void;
  /** Keep getting events of this pointer, also outside the element. */
  capture(event: PointerEvent): void;
  /** Position inside the element. */
  positionOf(event: MouseEvent): PointerOffset;
}

export const pointerScope = (element: HTMLElement, signal: AbortSignal): PointerInputScope => ({
  element,
  signal,
  get size() {
    return { width: element.offsetWidth, height: element.offsetHeight };
  },
  on: (type, handler, options) => element.addEventListener(type, handler, { ...options, signal }),
  capture: (e) => {
    try {
      element.setPointerCapture(e.pointerId);
    } catch {
      // The pointer is already gone. Its pointerup or pointercancel follows anyway.
    }
  },
  positionOf: (e) => {
    const box = element.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  },
});

/**
 * Raw access to pointer events, and the place for detectTapGestures, detectDragGestures, and detectTransformGestures.
 * As in Compose, the block runs again only when `key` changes; read newer values through rememberUpdatedState().
 *
 * Nothing here works with a keyboard. Offer the same action another way: a button, onKeyEvent(), or one of the
 * ready-made modifiers. When touch should not scroll the page, add css({ "touch-action": "none" }).
 */
export const pointerInput = (key: unknown, block: (scope: PointerInputScope) => (() => void) | void): ModifierChain =>
  Modifier.attach({
    name: "pointerInput+", key, value: null,
    setup: (el) => {
      const controller = new AbortController();
      const cleanup = block(pointerScope(el, controller.signal));
      return () => {
        controller.abort();
        cleanup?.();
      };
    },
  });

/** Browsers send a click after a drag or a long press. This stops that one, for the element and everything around it. */
export const swallowNextClick = (): void => {
  const done = () => {
    clearTimeout(timer);
    window.removeEventListener("click", stop, true);
  };
  const stop = (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    done();
  };
  window.addEventListener("click", stop, true);
  // It comes right after pointerup or not at all.
  const timer = setTimeout(done, 50);
};
