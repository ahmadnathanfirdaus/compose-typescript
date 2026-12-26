import { flushSync } from "../../runtime/composer.ts";
import { mutableStateOf, type State } from "../../runtime/state.ts";
import type { PointerInputScope } from "../../style/modifier/pointer-input.ts";
import { snapToStep, type Scale } from "./slider-math.ts";

/** What is being dragged. Handles are counted in the order of their inputs on the page. */
export interface DragTarget {
  scale: Scale;
  enabled: boolean;
  /** Goes up instead of along the line. */
  vertical?: boolean;
  /** Length of a handle along the track in px. Handles stay inside the track, like those of the browser. */
  thumbSize: number;
  /** The handle that a press at this value is for, or null when only the direction can tell. */
  handleAt: (value: number) => number | null;
  move: (handle: number, value: number) => void;
  finish: () => void;
  /** Goes back to the value this target was made with. */
  restore: () => void;
}

/** Mouse, finger, and pen on a slider that is drawn by the app. The keyboard belongs to its inputs. */
export class SliderDrag {
  /** The handle that is being dragged. */
  readonly active = mutableStateOf<number | null>(null);

  constructor(private readonly target: State<DragTarget>) {}

  finish(): void {
    // The last movement may still be on its way to the app and back.
    flushSync();
    this.target.value.finish();
  }

  readonly listen = (scope: PointerInputScope): void => {
    let pointer: number | null = null;
    let handle: number | null = null;
    let before: DragTarget | null = null;
    const move = (e: PointerEvent) => {
      const target = this.target.value;
      const value = valueAt(scope, e, target);
      if (handle === null) {
        // Both handles are here: the first real movement tells which one is meant.
        handle = target.handleAt(snapToStep(value, target.scale));
        if (handle === null) return;
        this.start(scope.element, handle);
      }
      target.move(handle, value);
    };
    scope.on("pointerdown", (e) => {
      if (pointer !== null || !e.isPrimary || e.button !== 0 || !this.target.value.enabled) return;
      pointer = e.pointerId;
      before = this.target.value;
      scope.capture(e);
      handle = this.target.value.handleAt(valueAt(scope, e, this.target.value));
      if (handle !== null) this.start(scope.element, handle);
      move(e);
    });
    // The browser would take the focus away from the handle again, and start to select text.
    scope.on("mousedown", (e) => e.preventDefault());
    scope.on("pointermove", (e) => { if (e.pointerId === pointer) move(e); });
    const stop = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      [pointer, handle] = [null, null];
      this.active.value = null;
      this.finish();
    };
    scope.on("pointerup", stop);
    scope.on("pointercancel", (e) => {
      // The finger turned out to scroll the page, and touched the slider on its way.
      if (e.pointerId === pointer) before!.restore();
      stop(e);
    });
  };

  private start(track: HTMLElement, handle: number): void {
    this.active.value = handle;
    // Arrow keys then go on from where the finger left it.
    track.querySelectorAll<HTMLElement>("input[type=range]")[handle]?.focus({ preventScroll: true });
  }
}

const valueAt = (scope: PointerInputScope, e: PointerEvent, { scale, vertical, thumbSize }: DragTarget): number => {
  const [{ width, height }, { x, y }] = [scope.size, scope.positionOf(e)];
  const [length, at] = vertical ? [height, height - y] : [width, x];
  const fraction = Math.min(1, Math.max(0, (at - thumbSize / 2) / Math.max(1, length - thumbSize)));
  const isTurned = !vertical && getComputedStyle(scope.element).direction === "rtl";
  return scale.min + (isTurned ? 1 - fraction : fraction) * (scale.max - scale.min);
};
