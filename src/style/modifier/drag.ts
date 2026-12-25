import { Modifier, type ModifierChain } from "../modifier.ts";
import type { MutableInteractionSource } from "./interaction-source.ts";
import { pointerScope, swallowNextClick, type PointerInputScope, type PointerOffset } from "./pointer-input.ts";
import { isTextEntry } from "./text-entry.ts";
import { VelocityTracker } from "./velocity-tracker.ts";

export type Orientation = "horizontal" | "vertical";

export interface DragGestures {
  onDragStart?: (at: PointerOffset) => void;
  onDrag: (delta: PointerOffset, event: PointerEvent) => void;
  /** Velocity in px per second. */
  onDragEnd?: (velocity: PointerOffset) => void;
  /** The browser took over (scrolling, a system gesture), or the element is gone. */
  onDragCancel?: () => void;
}
export interface DragDetection {
  /** Only start in this direction, and leave the other one to the page. */
  orientation?: Orientation;
  /** Start on press instead of after a few px. Clicks on the element are then lost. */
  startImmediately?: boolean;
}

/** While dragging, moving over text must not select it. */
export const blockSelection = (): (() => void) => {
  const { style } = document.documentElement;
  const names = ["user-select", "-webkit-user-select"];
  const before = names.map((n) => style.getPropertyValue(n));
  document.getSelection()?.removeAllRanges();
  for (const n of names) style.setProperty(n, "none");
  return () => names.forEach((n, i) => (before[i] ? style.setProperty(n, before[i]) : style.removeProperty(n)));
};

/**
 * One drag at a time, with the main button or the first finger. For touch, the element also needs a touch-action
 * that leaves this direction to the page: draggable() sets it.
 */
export const detectDragGestures = (scope: PointerInputScope, g: DragGestures, { orientation, startImmediately }: DragDetection = {}): void => {
  let stop: ((event?: PointerEvent) => void) | undefined;

  scope.on("pointerdown", (down) => {
    if (stop || down.defaultPrevented || !down.isPrimary || down.button !== 0 || isTextEntry(down.target)) return;
    const slop = startImmediately ? 0 : down.pointerType === "mouse" ? 3 : 8;
    const tracker = new VelocityTracker();
    const listening = new AbortController();
    let last: PointerOffset = { x: down.clientX, y: down.clientY };
    let allowSelection: (() => void) | undefined;

    const begin = () => {
      allowSelection = blockSelection();
      scope.capture(down);
      g.onDragStart?.(scope.positionOf(down));
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== down.pointerId) return;
      // Something inside this element is already dragging with this pointer.
      if (e.defaultPrevented) return stop!();
      const at = { x: e.clientX, y: e.clientY };
      const delta = { x: at.x - last.x, y: at.y - last.y };
      if (!allowSelection) {
        const [x, y] = [Math.abs(delta.x), Math.abs(delta.y)];
        const along = orientation === "horizontal" ? x : orientation === "vertical" ? y : Math.hypot(x, y);
        const across = orientation === "horizontal" ? y : orientation === "vertical" ? x : 0;
        if (across > slop && across > along && e.pointerType === "touch") return stop!();
        if (along <= slop) return;
        // Leave out the distance needed to be sure, so the element does not jump.
        const kept = 1 - slop / along;
        delta.x *= kept;
        delta.y *= kept;
        begin();
      }
      e.preventDefault();
      last = at;
      tracker.add(e.timeStamp, at);
      g.onDrag(delta, e);
    };

    stop = (e) => {
      stop = undefined;
      listening.abort();
      if (!allowSelection) return;
      allowSelection();
      if (e?.type !== "pointerup") return g.onDragCancel?.();
      swallowNextClick();
      g.onDragEnd?.(tracker.velocity(e.timeStamp));
    };
    const onEnd = (e: PointerEvent) => {
      if (e.pointerId === down.pointerId) stop?.(e);
    };
    // On window: before the drag starts nothing is captured yet, and a fast pointer leaves a small element at once.
    const { signal } = listening;
    window.addEventListener("pointermove", onMove, { signal });
    window.addEventListener("pointerup", onEnd, { signal });
    window.addEventListener("pointercancel", onEnd, { signal });
    if (startImmediately) begin();
  });
  // Links and images have a drag of their own, which would cancel this one.
  scope.on("dragstart", (e) => stop && e.preventDefault());
  scope.signal.addEventListener("abort", () => stop?.());
};

interface DragOptions {
  enabled?: boolean;
  interactionSource?: MutableInteractionSource;
  startDragImmediately?: boolean;
  onDragStarted?: (at: PointerOffset) => void;
  /**
   * How far one press of an arrow key moves, in px; the default is 16. The element can then get focus, so give it a
   * label and role. Pass false only when the same thing can be done another way, such as with a button.
   */
  keyboardStep?: number | false;
}
export interface DraggableOptions extends DragOptions {
  orientation: Orientation;
  /** Movement in px since the last call: to the right or down is positive. */
  onDelta: (delta: number) => void;
  /** Velocity in px per second; 0 when the drag was cancelled or done with the keyboard. */
  onDragStopped?: (velocity: number) => void;
  reverseDirection?: boolean;
}
export interface Draggable2DOptions extends DragOptions {
  onDelta: (delta: PointerOffset) => void;
  onDragStopped?: (velocity: PointerOffset) => void;
}

const ARROWS: Record<string, PointerOffset> = {
  ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
};
const ZERO: PointerOffset = { x: 0, y: 0 };

/** The options as the caller gave them, so equal options make equal chains. */
type AnyDrag = (Draggable2DOptions & { orientation?: undefined }) | DraggableOptions;
const along = (o: DraggableOptions, p: PointerOffset) => (o.orientation === "horizontal" ? p.x : p.y) * (o.reverseDirection ? -1 : 1);
const moved = (o: AnyDrag, delta: PointerOffset) => (o.orientation ? o.onDelta(along(o, delta)) : o.onDelta(delta));
const stopped = (o: AnyDrag, velocity: PointerOffset) => {
  o.interactionSource?.emit("drag", false);
  if (o.orientation) o.onDragStopped?.(along(o, velocity));
  else o.onDragStopped?.(velocity);
};

const startDraggable = (el: HTMLElement, read: () => AnyDrag): (() => void) => {
  const controller = new AbortController();
  const scope = pointerScope(el, controller.signal);
  const { orientation, startDragImmediately } = read();
  detectDragGestures(scope, {
    onDragStart: (at) => {
      read().interactionSource?.emit("press", false);
      read().interactionSource?.emit("drag", true);
      read().onDragStarted?.(at);
    },
    onDrag: (delta) => moved(read(), delta),
    onDragEnd: (velocity) => stopped(read(), velocity),
    onDragCancel: () => stopped(read(), ZERO),
  }, { orientation, startImmediately: startDragImmediately });
  scope.on("keydown", (e) => {
    const o = read();
    const { keyboardStep: step = 16 } = o;
    const arrow = ARROWS[e.key];
    if (!step || !arrow || e.target !== el || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    if ((orientation === "horizontal" && !arrow.x) || (orientation === "vertical" && !arrow.y)) return;
    e.preventDefault();
    o.onDragStarted?.({ x: el.offsetWidth / 2, y: el.offsetHeight / 2 });
    moved(o, { x: arrow.x * step, y: arrow.y * step });
    stopped(o, ZERO);
  });
  return () => controller.abort();
};

const TOUCH = { horizontal: "pan-y pinch-zoom", vertical: "pan-x pinch-zoom", both: "none" };
const dragModifier = (o: AnyDrag): ModifierChain => {
  if (o.enabled === false) return Modifier;
  const { orientation = "both", keyboardStep = 16 } = o;
  const m = Modifier.css({ "touch-action": TOUCH[orientation] });
  return (keyboardStep ? m.focusable() : m)
    .attach<AnyDrag>({ name: `draggable-${orientation}`, key: Boolean(o.startDragImmediately), value: o, setup: startDraggable });
};

/**
 * Reports dragging in one direction; the other direction still scrolls the page. It does not move anything itself:
 *
 *   Modifier.graphicsLayer(() => ({ translationX: x.value }))
 *     .then(draggable({ orientation: "horizontal", onDelta: (d) => (x.value += d) }))
 *
 * A click after a drag is dropped, so it combines with clickable().
 */
export const draggable = (o: DraggableOptions): ModifierChain => dragModifier(o);

/** Dragging in every direction. Touch then no longer scrolls the page from this element. */
export const draggable2D = (o: Draggable2DOptions): ModifierChain => dragModifier({ ...o, orientation: undefined });
