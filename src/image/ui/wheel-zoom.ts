import type { PointerInputScope, PointerOffset } from "../../style/modifier/pointer-input.ts";

/** Firefox counts lines instead of px. */
const LINE_PX = 16;
/** One notch of a mouse wheel gives 100 or more, a trackpad only a few. Neither should jump. */
const MAX_STEP = 60;

/** Zooms with a plain wheel. With ctrl it is a pinch on a trackpad, which detectTransformGestures() already handles. */
export const wheelZoom = (scope: PointerInputScope, onZoom: (factor: number, at: PointerOffset) => void): void => {
  scope.on("wheel", (e) => {
    if (e.ctrlKey || e.defaultPrevented) return;
    e.preventDefault();
    const amount = e.deltaY * (e.deltaMode === 1 ? LINE_PX : 1);
    onZoom(Math.exp(-Math.min(MAX_STEP, Math.max(-MAX_STEP, amount)) / 250), scope.positionOf(e));
  }, { passive: false });
};
