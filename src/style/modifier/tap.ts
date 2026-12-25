import { Modifier, type ModifierChain } from "../modifier.ts";
import { isActivation, type ClickableOptions } from "./interaction.ts";
import { pointerScope, swallowNextClick, type PointerInputScope, type PointerOffset } from "./pointer-input.ts";

const LONG_PRESS = 500;
const DOUBLE_TAP = 300;
const SLOP = 10;

export interface TapGestures {
  onPress?: (at: PointerOffset) => void;
  /** Waits a moment for a second tap when onDoubleTap is given. */
  onTap?: (at: PointerOffset) => void;
  onDoubleTap?: (at: PointerOffset) => void;
  onLongPress?: (at: PointerOffset) => void;
}

/** Long press with a finger, pen, or mouse, and through the context menu: right click, the menu key, Shift+F10. */
const detectLongPress = (scope: PointerInputScope, onLongPress: (at: PointerOffset) => void): void => {
  let [timer, down, fired] = [0, false, false];
  let start: PointerOffset = { x: 0, y: 0 };
  const cancel = () => clearTimeout(timer);
  const fire = (e: MouseEvent) => {
    cancel();
    fired = down;
    onLongPress(scope.positionOf(e));
  };
  const release = () => {
    cancel();
    down = false;
  };
  scope.on("pointerdown", (e) => {
    cancel();
    [down, fired] = [true, false];
    if (!e.isPrimary || e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY };
    timer = window.setTimeout(() => fire(e), LONG_PRESS);
  });
  scope.on("pointermove", (e) => {
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > SLOP) cancel();
  });
  scope.on("pointerup", (e) => {
    release();
    if (fired && e.button === 0) swallowNextClick();
  });
  scope.on("pointercancel", release);
  scope.on("pointerleave", release);
  scope.on("contextmenu", (e) => {
    if (e.defaultPrevented) return;
    e.preventDefault();
    // Android opens the menu for the same press that the timer is counting.
    if (!(down && fired)) fire(e);
  });
  scope.signal.addEventListener("abort", cancel);
};

/** For use in pointerInput(). On anything people should be able to activate, prefer combinedClickable(). */
export const detectTapGestures = (scope: PointerInputScope, g: TapGestures): void => {
  let waiting = 0;
  if (g.onPress) scope.on("pointerdown", (e) => g.onPress!(scope.positionOf(e)));
  if (g.onLongPress) detectLongPress(scope, g.onLongPress);
  scope.on("click", (e) => {
    const at = scope.positionOf(e);
    if (!g.onDoubleTap) return g.onTap?.(at);
    if (waiting) {
      clearTimeout(waiting);
      waiting = 0;
      return g.onDoubleTap(at);
    }
    waiting = window.setTimeout(() => {
      waiting = 0;
      g.onTap?.(at);
    }, DOUBLE_TAP);
  });
  scope.signal.addEventListener("abort", () => clearTimeout(waiting));
};

export interface CombinedClickableOptions extends ClickableOptions {
  onClick: () => void;
  /** Long press, right click, the menu key, Shift+F10, or Shift+Enter. */
  onLongClick?: () => void;
  /** Two clicks, or Enter twice. Makes a single click wait 300 ms, so use it with care. */
  onDoubleClick?: () => void;
  /** Written as instructions, because people hear them: "Hold to delete". */
  onLongClickLabel?: string;
  onDoubleClickLabel?: string;
}

/** The current options of each element. The handlers can then be the same functions for every chain. */
const active = new WeakMap<EventTarget, () => CombinedClickableOptions>();
/** Clicks that may still become a double click. */
const waitingClicks = new WeakMap<EventTarget, number>();
const forget = (el: EventTarget) => {
  clearTimeout(waitingClicks.get(el));
  return waitingClicks.delete(el);
};
const click = (el: EventTarget) => {
  const read = active.get(el);
  if (!read) return;
  if (!read().onDoubleClick) return read().onClick();
  if (forget(el)) return read().onDoubleClick!();
  waitingClicks.set(el, window.setTimeout(() => {
    waitingClicks.delete(el);
    read().onClick();
  }, DOUBLE_TAP));
};
const onClickEvent = (e: MouseEvent) => click(e.currentTarget!);
const onKeyDown = (e: KeyboardEvent) => {
  if (!isActivation(e) || e.repeat) return;
  const longClick = e.shiftKey && active.get(e.currentTarget!)?.().onLongClick;
  if (longClick) longClick();
  else click(e.currentTarget!);
};
const startCombinedClickable = (el: HTMLElement, read: () => CombinedClickableOptions) => {
  const controller = new AbortController();
  active.set(el, read);
  if (read().onLongClick) detectLongPress(pointerScope(el, controller.signal), () => read().onLongClick?.());
  return () => {
    controller.abort();
    active.delete(el);
    forget(el);
  };
};

/**
 * clickable() with long click and double click. Replaces clickable() on the same element.
 * Long click and double click are hard to discover: offer the same actions in a menu or button too.
 */
export const combinedClickable = (o: CombinedClickableOptions): ModifierChain => {
  const label = [o.onClickLabel, o.onLongClickLabel, o.onDoubleClickLabel].filter(Boolean).join(". ") || undefined;
  if (o.enabled === false) return Modifier.clickable(o.onClick, { ...o, onClickLabel: label });

  const m = Modifier.clickable(o.onClick, { ...o, onClickLabel: label })
    // Without this, two taps zoom the page, and holding a finger down selects text or opens the system menu.
    .css({ ...(o.onDoubleClick && { "touch-action": "manipulation" }), ...(o.onLongClick && { "user-select": "none", "-webkit-user-select": "none", "-webkit-touch-callout": "none" }) })
    .on("click", onClickEvent)
    .on("keydown", onKeyDown);
  return (o.onLongClick ? m.attr("aria-keyshortcuts", "Shift+Enter") : m)
    .attach<CombinedClickableOptions>({ name: "combinedClickable", key: Boolean(o.onLongClick), value: o, setup: startCombinedClickable });
};
