import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { detectDragGestures } from "../../style/modifier/drag.ts";
import { pointerScope } from "../../style/modifier/pointer-input.ts";

export interface SeekableOptions {
  /** Without a duration there is nothing to seek in. */
  durationMs: number | null;
  positionMs: number;
  onSeek: (positionMs: number) => void;
  /** While dragging, before anything is decided. null once it is over. */
  onScrub?: (positionMs: number | null) => void;
  /** Where the mouse or finger points. null when it is gone. */
  onPoint?: (positionMs: number | null) => void;
  label: string;
  /** The position in words, for screen readers. */
  valueText: string;
}

/** The same steps as the keyboard shortcuts of the player. */
export const SEEK_STEP_MILLIS = 5000;
const toSeconds = (millis: number) => Math.floor(millis / 1000);

const targetOfKey = (key: string, { positionMs, durationMs }: { positionMs: number; durationMs: number }): number | null => {
  switch (key) {
    case "ArrowRight": case "ArrowUp": return positionMs + SEEK_STEP_MILLIS;
    case "ArrowLeft": case "ArrowDown": return positionMs - SEEK_STEP_MILLIS;
    case "PageUp": return positionMs + durationMs / 10;
    case "PageDown": return positionMs - durationMs / 10;
    case "Home": return 0;
    case "End": return durationMs;
    default: return null;
  }
};

const startSeeking = (el: HTMLElement, read: () => SeekableOptions): (() => void) => {
  const controller = new AbortController();
  const scope = pointerScope(el, controller.signal);
  const clamp = (millis: number) => Math.min(read().durationMs ?? 0, Math.max(0, millis));
  const at = (event: MouseEvent) => clamp((scope.positionOf(event).x / (scope.size.width || 1)) * (read().durationMs ?? 0));
  let target = 0;
  const scrub = (event: PointerEvent) => {
    target = at(event);
    read().onScrub?.(target);
    read().onPoint?.(target);
  };
  const end = () => {
    read().onScrub?.(null);
    read().onPoint?.(null);
  };

  // Before the drag starts, so the first press already counts.
  scope.on("pointerdown", (e) => {
    if (e.isPrimary && e.button === 0) target = at(e);
  });
  detectDragGestures(scope, {
    onDragStart: () => {
      read().onScrub?.(target);
      read().onPoint?.(target);
    },
    onDrag: (_, event) => scrub(event),
    onDragEnd: () => {
      read().onSeek(target);
      end();
    },
    // The page scrolled instead: leave the position as it was.
    onDragCancel: end,
  }, { orientation: "horizontal", startImmediately: true });

  scope.on("pointermove", (e) => {
    if (e.pointerType === "mouse" && !e.buttons) read().onPoint?.(at(e));
  });
  scope.on("pointerleave", (e) => {
    if (!e.buttons) read().onPoint?.(null);
  });
  scope.on("keydown", (e) => {
    const { durationMs, positionMs, onSeek } = read();
    if (durationMs === null || e.ctrlKey || e.altKey || e.metaKey) return;
    const next = targetOfKey(e.key, { positionMs, durationMs });
    if (next === null) return;
    e.preventDefault();
    onSeek(clamp(next));
  });
  return () => controller.abort();
};

/** Turns an element into a slider for time: press or drag to a point, or use the arrow keys, Page Up and Down, Home, and End. */
export const seekable = (o: SeekableOptions): ModifierChain => {
  const isKnown = o.durationMs !== null;
  const slider = Modifier.attrs({
    role: "slider", "aria-label": o.label, "aria-valuetext": o.valueText, "aria-valuemin": 0,
    "aria-valuemax": toSeconds(o.durationMs ?? 0), "aria-valuenow": toSeconds(o.positionMs), "aria-disabled": isKnown ? undefined : "true",
  }).focusable();
  // Time runs from left to right in media players, also in languages that do not.
  return !isKnown ? slider : slider.css({ cursor: "pointer", direction: "ltr", "touch-action": "pan-y pinch-zoom" })
    .attach<SeekableOptions>({ name: "seekable", value: o, setup: startSeeking });
};
