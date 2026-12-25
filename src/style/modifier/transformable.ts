import { Modifier, type ModifierChain } from "../modifier.ts";
import { pointerScope, swallowNextClick, type PointerInputScope, type PointerOffset } from "./pointer-input.ts";

export interface TransformChange {
  /** Multiply the current scale by this. */
  zoom: number;
  /** Add to the current position, in px. */
  pan: PointerOffset;
  /** Add to the current rotation, in degrees. */
  rotation: number;
  /** Point between the fingers, or under the mouse, from the top left of the element. */
  centroid: PointerOffset;
}
export interface TransformGestures {
  onTransform: (change: TransformChange) => void;
  onStart?: () => void;
  onEnd?: () => void;
  /** One finger or the mouse moves the content. Turn it off at scale 1, so the page can scroll. The default is true. */
  canPan?: () => boolean;
}

/** Safari on a Mac reports a trackpad pinch with these instead of ctrl + wheel. */
interface GestureEvent extends UIEvent {
  scale: number;
  rotation: number;
  clientX: number;
  clientY: number;
}

const NO_PAN: PointerOffset = { x: 0, y: 0 };
const SLOP = 6;

/** Pinch, rotate, and move with touch or mouse, and pinch on a trackpad (which browsers report as ctrl + wheel). */
export const detectTransformGestures = (scope: PointerInputScope, g: TransformGestures): void => {
  const { element } = scope;
  const pointers = new Map<number, PointerOffset>();
  let active = false;
  /** Where a single pointer went down, while it is not certain yet that it moves the content. */
  let pressed: PointerOffset | undefined;

  const begin = () => {
    if (active) return;
    active = true;
    g.onStart?.();
  };
  const measure = () => {
    const [a, b = a] = [...pointers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(b.x - a.x, b.y - a.y), angle: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI };
  };
  const inside = (x: number, y: number): PointerOffset => {
    const box = element.getBoundingClientRect();
    return { x: x - box.left, y: y - box.top };
  };

  scope.on("pointerdown", (e) => {
    if (e.button !== 0 || pointers.size === 2) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    pressed = pointers.size === 1 ? { x: e.clientX, y: e.clientY } : undefined;
    if (pointers.size < 2) return;
    for (const id of pointers.keys()) scope.capture({ pointerId: id } as PointerEvent);
    begin();
  });
  scope.on("pointermove", (e) => {
    if (!pointers.has(e.pointerId) || e.defaultPrevented) return;
    if (pointers.size === 1) {
      if (!(g.canPan?.() ?? true)) return void pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pressed) {
        if (Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) <= SLOP) return;
        pressed = undefined;
        // Start from here, so the content does not jump.
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        scope.capture(e);
        return begin();
      }
    }
    e.preventDefault();
    const before = measure();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const after = measure();
    let rotation = after.angle - before.angle;
    if (Math.abs(rotation) > 180) rotation -= Math.sign(rotation) * 360;
    g.onTransform({
      zoom: before.distance && after.distance ? after.distance / before.distance : 1,
      pan: { x: after.x - before.x, y: after.y - before.y },
      rotation,
      centroid: inside(after.x, after.y),
    });
  });
  const release = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId) || pointers.size || !active) return;
    active = false;
    if (e.type === "pointerup") swallowNextClick();
    g.onEnd?.();
  };
  scope.on("pointerup", release);
  scope.on("pointercancel", release);
  scope.on("dragstart", (e) => e.preventDefault());

  const once = (change: Partial<TransformChange>) => {
    g.onStart?.();
    g.onTransform({ zoom: 1, rotation: 0, pan: NO_PAN, centroid: NO_PAN, ...change });
    g.onEnd?.();
  };
  scope.on("wheel", (e) => {
    if (!e.ctrlKey || e.defaultPrevented) return;
    e.preventDefault();
    // A mouse wheel gives steps of 100 or more, a trackpad only a few.
    const amount = Math.min(25, Math.max(-25, e.deltaY));
    once({ zoom: Math.exp(-amount / 100), centroid: inside(e.clientX, e.clientY) });
  }, { passive: false });

  let previous = { scale: 1, rotation: 0 };
  const onGesture = (event: Event) => {
    event.preventDefault();
    const e = event as GestureEvent;
    // iOS sends these next to the pointer events that were handled above.
    if (pointers.size) return;
    if (e.type === "gesturechange") {
      once({ zoom: e.scale / previous.scale, rotation: e.rotation - previous.rotation, centroid: inside(e.clientX, e.clientY) });
    }
    previous = { scale: e.scale, rotation: e.rotation };
  };
  for (const type of ["gesturestart", "gesturechange"]) element.addEventListener(type, onGesture, { signal: scope.signal, passive: false });
  scope.signal.addEventListener("abort", () => {
    if (active) g.onEnd?.();
  });
};

export interface TransformableOptions extends Omit<TransformGestures, "canPan"> {
  enabled?: boolean;
  canPan?: boolean;
  /** + and - zoom, arrow keys move, [ and ] rotate. Turn off only when buttons do the same. */
  keyboard?: boolean;
}

const KEYS: Record<string, Partial<TransformChange>> = {
  "+": { zoom: 1.2 }, "=": { zoom: 1.2 }, "-": { zoom: 1 / 1.2 }, "[": { rotation: -15 }, "]": { rotation: 15 },
  ArrowLeft: { pan: { x: 40, y: 0 } }, ArrowRight: { pan: { x: -40, y: 0 } }, ArrowUp: { pan: { x: 0, y: 40 } }, ArrowDown: { pan: { x: 0, y: -40 } },
};

/**
 * Pinch, rotate, and move. Put it on a container that stays in place, and graphicsLayer() on the content inside.
 * Give the container a role and label, because it can get focus.
 */
export const transformable = (o: TransformableOptions): ModifierChain => {
  if (o.enabled === false) return Modifier;
  const { canPan = true, keyboard = true } = o;
  const m = Modifier.css({ "touch-action": canPan ? "none" : "pan-x pan-y" });
  return (keyboard ? m.focusable() : m).attach<TransformableOptions>({
    name: "transformable", value: o,
    setup: (el, read) => {
      const controller = new AbortController();
      const scope = pointerScope(el, controller.signal);
      detectTransformGestures(scope, {
        onTransform: (change) => read().onTransform(change),
        onStart: () => read().onStart?.(),
        onEnd: () => read().onEnd?.(),
        canPan: () => read().canPan ?? true,
      });
      scope.on("keydown", (e) => {
        const { keyboard: on = true, canPan: pan = true, onTransform, onStart, onEnd } = read();
        const change = KEYS[e.key];
        if (!on || !change || (change.pan && !pan) || e.target !== el || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
        e.preventDefault();
        onStart?.();
        onTransform({ zoom: 1, rotation: 0, pan: NO_PAN, centroid: { x: el.offsetWidth / 2, y: el.offsetHeight / 2 }, ...change });
        onEnd?.();
      });
      return () => controller.abort();
    },
  });
};
