import type { Animatable } from "../../animation/animatable.ts";
import { spring } from "../../animation/specs.ts";
import type { PointerInputScope, PointerOffset } from "../../style/modifier/pointer-input.ts";
import { detectTapGestures } from "../../style/modifier/tap.ts";
import { detectTransformGestures } from "../../style/modifier/transformable.ts";
import { VelocityTracker } from "../../style/modifier/velocity-tracker.ts";
import type { Point } from "./crop-geometry.ts";
import { PAGE_SPRING, type ViewerZoom } from "./viewer-zoom.ts";
import { wheelZoom } from "./wheel-zoom.ts";

export interface ViewerGestures {
  zoom: ViewerZoom;
  /** Which page is in the middle; 1.5 is halfway between the second and third. */
  position: Animatable;
  /** How far the picture has been pulled down, in px. */
  pull: Animatable;
  index: () => number;
  count: () => number;
  goTo: (index: number) => void;
  dismiss: () => void;
}

/** px per second. */
const FLICK = 300;
const THROW_AWAY = 700;
const PULL_TO_CLOSE = 120;
/** There is nothing beyond the first and last picture, and pulling should feel like it. */
const EDGE_RESISTANCE = 0.3;

/** What one finger does is decided by its first movement, and stays that way until it is lifted. */
type Mode = "undecided" | "zoom" | "swipe" | "pull" | "nothing";

/** Which page to go to when a swipe ends. `offset` is the part of a page that was moved, to the next one is positive. */
export const pageAfterSwipe = (index: number, count: number, offset: number, velocityX: number): number => {
  const flick = velocityX < -FLICK ? 1 : velocityX > FLICK ? -1 : 0;
  // A flick back cancels the swipe.
  const step = flick ? (Math.sign(offset) === flick ? flick : 0) : Math.round(offset);
  return Math.min(count - 1, Math.max(0, index + Math.max(-1, Math.min(1, step))));
};

export const listenToViewer = (scope: PointerInputScope, g: ViewerGestures): void => {
  const { zoom, position, pull } = g;
  let mode: Mode = "undecided";
  let tracker = new VelocityTracker();
  let moved: PointerOffset = { x: 0, y: 0 };
  const fromCenter = (at: Point): Point => ({ x: at.x - scope.size.width / 2, y: at.y - scope.size.height / 2 });
  const backToPage = () => void position.animateTo(g.index(), { animationSpec: PAGE_SPRING });

  const modeFor = (pan: Point): Mode => {
    if (zoom.isZoomed) return "zoom";
    if (Math.abs(pan.x) > Math.abs(pan.y)) return "swipe";
    return pan.y > 0 ? "pull" : "nothing";
  };

  detectTransformGestures(scope, {
    onStart: () => {
      mode = "undecided";
      tracker = new VelocityTracker();
      moved = { x: 0, y: 0 };
      zoom.hold();
    },
    onTransform: ({ zoom: factor, pan, centroid }) => {
      if (factor !== 1 && mode !== "zoom") {
        if (mode === "swipe") backToPage();
        if (mode === "pull") pull.snapTo(0);
        mode = "zoom";
      }
      if (mode === "undecided" && (pan.x || pan.y)) mode = modeFor(pan);
      moved = { x: moved.x + pan.x, y: moved.y + pan.y };
      tracker.add(performance.now(), moved);

      if (mode === "zoom") zoom.transform(factor, pan, fromCenter(centroid));
      else if (mode === "swipe") {
        const next = position.value - pan.x / (scope.size.width || 1);
        const isPastEdge = next < 0 || next > g.count() - 1;
        position.snapTo(isPastEdge ? position.value - (pan.x * EDGE_RESISTANCE) / (scope.size.width || 1) : next);
      } else if (mode === "pull") pull.snapTo(Math.max(0, pull.value + pan.y));
    },
    onEnd: () => {
      const velocity = tracker.velocity(performance.now());
      if (mode === "zoom") zoom.release(velocity);
      else if (mode === "swipe") {
        const target = pageAfterSwipe(g.index(), g.count(), position.value - g.index(), velocity.x);
        if (target === g.index()) backToPage();
        else g.goTo(target);
      } else if (mode === "pull") {
        if (pull.value > PULL_TO_CLOSE || velocity.y > THROW_AWAY) g.dismiss();
        else void pull.animateTo(0, { animationSpec: spring({ stiffness: 400, visibilityThreshold: 0.5 }) });
      }
      mode = "undecided";
    },
  });
  detectTapGestures(scope, { onDoubleTap: (at) => zoom.toggle(fromCenter(at)) });
  wheelZoom(scope, (factor, at) => zoom.zoomBy(factor, fromCenter(at)));
};
