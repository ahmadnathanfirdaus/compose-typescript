import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { anchoredDraggable } from "../../style/modifier/anchored-draggable.ts";
import { detectDragGestures } from "../../style/modifier/drag.ts";
import { nestedScroll, type NestedScrollConnection } from "../../style/modifier/nested-scroll.ts";
import { pointerInput, type PointerInputScope } from "../../style/modifier/pointer-input.ts";
import { VelocityTracker } from "../../style/modifier/velocity-tracker.ts";
import type { SheetState } from "./sheet-state.ts";

const isSideways = ({ edge }: SheetState): boolean => edge === "left" || edge === "right";
/** 1 when moving right or down takes the sheet off the screen. */
const direction = ({ edge }: SheetState): 1 | -1 => (edge === "bottom" || edge === "right" ? 1 : -1);

/** Where the sheet is now, for graphicsLayer(). */
export const sheetTranslation = (state: SheetState): { translationX: number } | { translationY: number } => {
  const moved = state.offset * direction(state);
  return isSideways(state) ? { translationX: moved } : { translationY: moved };
};

/** Drags the sheet with the mouse, a finger, or the arrow keys. */
export const dragsSheet = (state: SheetState, keyboard: boolean): ModifierChain => {
  const reversed = direction(state) < 0;
  return anchoredDraggable(state.drag, { orientation: isSideways(state) ? "horizontal" : "vertical", ...(reversed && { reverseDirection: true }), keyboard });
};

/** Lets a finger on the content move the sheet: open until it is fully open, and closed once the content is at its end. */
export class SheetScroll {
  private tracker: VelocityTracker | null = null;

  constructor(private readonly state: SheetState, private readonly enabled: () => boolean) {}

  readonly connection: NestedScrollConnection = {
    onPreScroll: (available, source) => {
      const away = available.y * direction(this.state);
      if (source !== "touch" || away >= 0 || this.state.offset <= 0 || !this.enabled()) return;
      return this.move(Math.max(away, -this.state.offset));
    },
    onPostScroll: (_consumed, available, source) => {
      const away = available.y * direction(this.state);
      if (source !== "touch" || away <= 0 || !this.enabled()) return;
      return this.move(away);
    },
  };
  readonly end = (e: TouchEvent) => {
    const { tracker } = this;
    this.tracker = null;
    if (tracker) void this.state.drag.settle(tracker.velocity(e.timeStamp).y);
  };

  private move(away: number) {
    if (!this.tracker) {
      this.tracker = new VelocityTracker();
      this.state.drag.startDrag();
    }
    this.state.drag.dispatchRawDelta(away);
    this.tracker.add(performance.now(), { x: 0, y: this.state.offset });
    return { x: 0, y: away * direction(this.state) };
  }

  get modifier(): ModifierChain {
    return nestedScroll(this.connection).on("touchend", this.end).on("touchcancel", this.end);
  }
}

/** A finger drags sideways from anywhere in the content. The mouse does not, because it selects text. */
const dragsSideways = (state: SheetState): ModifierChain => {
  const { onDragStarted, onDelta, onDragStopped } = state.drag.dragCallbacks;
  return Modifier.css({ "touch-action": "pan-y pinch-zoom" }).then(pointerInput(state, (scope) => {
    const forFingers: PointerInputScope = {
      ...scope, get size() { return scope.size; },
      on: (type, handler, options) =>
        scope.on(type, (e) => { if (!(e instanceof PointerEvent) || e.type !== "pointerdown" || e.pointerType !== "mouse") handler(e); }, options),
    };
    detectDragGestures(forFingers, {
      onDragStart: onDragStarted,
      onDrag: ({ x }) => onDelta(x * direction(state)),
      onDragEnd: ({ x }) => onDragStopped(x * direction(state)),
      onDragCancel: () => onDragStopped(0),
    }, { orientation: "horizontal" });
  }));
};

/** For the content of a sheet: at the left or right it is a drag across, at the top or bottom it goes together with scrolling. */
export const contentDragsSheet = (state: SheetState, enabled: () => boolean): ModifierChain =>
  (isSideways(state) ? dragsSideways(state) : new SheetScroll(state, enabled).modifier);
