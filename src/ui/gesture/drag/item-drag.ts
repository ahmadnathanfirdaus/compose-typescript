import { blockSelection } from "../../../style/modifier/drag.ts";
import { swallowNextClick, type PointerOffset } from "../../../style/modifier/pointer-input.ts";
import { isTextEntry } from "../../../style/modifier/text-entry.ts";

/** Shorter than the long press of the browser, so its own menu does not come first. */
const HOLD_MS = 350;
const HOLD_SLOP = 10;
const MOUSE_SLOP = 5;

export interface ItemDrag {
  /** Called when the press turns into a drag. Positions are in the window. */
  onStart: (at: PointerOffset, event: PointerEvent) => void;
  onMove: (at: PointerOffset) => void;
  onEnd: (at: PointerOffset) => void;
  /** Escape, or the browser took over. */
  onCancel: () => void;
}
export interface ItemDragOptions {
  /** For a handle, which is only there to be dragged: fingers do not have to hold it first. */
  isHandle?: boolean;
  isEnabled?: (event: PointerEvent) => boolean;
}

/** Presses that something further inside is already looking at. */
const claimed = new WeakSet<Event>();

/**
 * Picking up a whole thing, as opposed to moving something along with the finger. A mouse or pen drags right away;
 * a finger holds still for a moment first, so swiping over the element still scrolls the page.
 */
export const detectItemDrag = (element: HTMLElement, signal: AbortSignal, drag: ItemDrag, { isHandle, isEnabled }: ItemDragOptions = {}): void => {
  let stop: ((end?: PointerOffset) => void) | null = null;
  let isDragging = false;

  element.addEventListener("pointerdown", (down) => {
    if (stop || claimed.has(down) || down.defaultPrevented || !down.isPrimary || down.button !== 0 || isTextEntry(down.target)) return;
    if (isEnabled && !isEnabled(down)) return;
    claimed.add(down);
    const isTouch = down.pointerType === "touch";
    const mustHold = isTouch && !isHandle;
    const listening = new AbortController();
    const start: PointerOffset = { x: down.clientX, y: down.clientY };
    let at = start;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let allowSelection: (() => void) | undefined;

    const begin = () => {
      clearTimeout(timer);
      isDragging = true;
      allowSelection = blockSelection();
      try {
        element.setPointerCapture(down.pointerId);
      } catch {
        // The pointer is already gone, and its last event follows.
      }
      drag.onStart(start, down);
    };
    stop = (end) => {
      stop = null;
      clearTimeout(timer);
      listening.abort();
      if (!isDragging) return;
      isDragging = false;
      allowSelection?.();
      swallowNextClick();
      if (end) drag.onEnd(end);
      else drag.onCancel();
    };

    const options = { signal: listening.signal, capture: true };
    window.addEventListener("pointermove", (e) => {
      if (e.pointerId !== down.pointerId) return;
      at = { x: e.clientX, y: e.clientY };
      const distance = Math.hypot(at.x - start.x, at.y - start.y);
      if (!isDragging) {
        if (mustHold) {
          if (distance > HOLD_SLOP) stop?.();
          return;
        }
        if (distance < MOUSE_SLOP) return;
        begin();
      }
      // Tells a swipe or drag around this one to stay out of it.
      e.preventDefault();
      drag.onMove(at);
    }, options);
    window.addEventListener("pointerup", (e) => e.pointerId === down.pointerId && stop?.({ x: e.clientX, y: e.clientY }), options);
    window.addEventListener("pointercancel", (e) => e.pointerId === down.pointerId && stop?.(), options);
    // Before a dialog around it sees the key and closes.
    window.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !isDragging) return;
      e.preventDefault();
      e.stopPropagation();
      stop?.();
    }, options);
    window.addEventListener("contextmenu", (e) => isTouch && e.preventDefault(), options);
    if (mustHold) timer = setTimeout(begin, HOLD_MS);
  }, { signal });

  // Registered from the start: Safari ignores one that is added while the finger is already down.
  element.addEventListener("touchmove", (e) => isDragging && e.cancelable && e.preventDefault(), { signal, passive: false });
  // Links and pictures have a drag of their own, which would end this one.
  element.addEventListener("dragstart", (e) => stop && !e.defaultPrevented && e.preventDefault(), { signal });
  signal.addEventListener("abort", () => stop?.());
};

/** CSS for something that can be picked up. */
export const HOLD_CSS = { "user-select": "none", "-webkit-user-select": "none", "-webkit-touch-callout": "none" };
