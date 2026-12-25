import { Animatable } from "../../animation/animatable.ts";
import { spring, tween } from "../../animation/specs.ts";
import { derivedStateOf } from "../../runtime/state.ts";
import type { ImageSize } from "../types.ts";
import type { Point } from "./crop-geometry.ts";

/** Offsets are in px from the middle of the screen, and points as well. */
export interface ZoomView extends Point {
  scale: number;
}
export interface ZoomRules {
  /** Size of the picture on screen without zooming. */
  content: ImageSize;
  area: ImageSize;
  maxScale: number;
}

const CENTER: ZoomView = { scale: 1, x: 0, y: 0 };
/** Two taps or a double click. */
const TAP_SCALE = 2.5;
/** How small a pinch may make the picture before it springs back. */
const MIN_PINCH = 0.7;

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** As large as it fits, but never larger than it is. The same as `object-fit: scale-down`. */
export const fittedSize = (picture: ImageSize, area: ImageSize): ImageSize => {
  const scale = Math.min(1, area.width / picture.width, area.height / picture.height);
  return { width: picture.width * scale, height: picture.height * scale };
};
export const zoomRules = (picture: ImageSize, area: ImageSize): ZoomRules => {
  const content = fittedSize(picture, area);
  // Large photos can be seen pixel by pixel.
  return { content, area, maxScale: Math.max(4, picture.width / content.width) };
};

/** How far the picture can move until its edge reaches the edge of the screen. */
export const panLimits = ({ content, area }: ZoomRules, scale: number): Point => ({
  x: Math.max(0, (content.width * scale - area.width) / 2), y: Math.max(0, (content.height * scale - area.height) / 2),
});
export const keepOnScreen = (rules: ZoomRules, { scale, x, y }: ZoomView): ZoomView => {
  const limit = panLimits(rules, scale);
  return { scale, x: between(x, -limit.x, limit.x), y: between(y, -limit.y, limit.y) };
};
/** Zooms while the point `at` stays under the finger or mouse. */
export const zoomAround = (rules: ZoomRules, view: ZoomView, factor: number, at: Point, minScale = 1): ZoomView => {
  const scale = between(view.scale * factor, minScale, rules.maxScale);
  const by = scale / view.scale;
  return keepOnScreen(rules, { scale, x: at.x - (at.x - view.x) * by, y: at.y - (at.y - view.y) * by });
};

/** The zoom of the picture that is shown now. `rules` is null while its size is not known. */
export class ViewerZoom {
  private readonly scale = new Animatable(1);
  private readonly x = new Animatable(0);
  private readonly y = new Animatable(0);
  private readonly zoomed = derivedStateOf(() => this.scale.value > 1.01);

  constructor(private readonly rules: () => ZoomRules | null) {}

  /** Read it in graphicsLayer(), because it changes on every frame. */
  get view(): ZoomView { return { scale: this.scale.value, x: this.x.value, y: this.y.value }; }
  /** Only changes when zooming starts or ends. */
  get isZoomed(): boolean { return this.zoomed.value; }

  /** Follows the fingers. */
  transform(factor: number, pan: Point, at: Point): void {
    this.set((rules, { scale, x, y }) => zoomAround(rules, { scale, x: x + pan.x, y: y + pan.y }, factor, at, MIN_PINCH));
  }
  /** The fingers are gone: the picture slides on until an edge, or springs back when it was made too small. */
  release(velocity: Point): void {
    const rules = this.rules();
    if (!rules) return;
    if (this.scale.value < 1) return this.animate(CENTER);
    const limit = panLimits(rules, this.scale.value);
    for (const axis of ["x", "y"] as const) {
      this[axis].updateBounds(-limit[axis], limit[axis]);
      if (limit[axis] && Math.abs(velocity[axis]) > 50) void this[axis].animateDecay(velocity[axis]);
    }
  }
  /** For the wheel. */
  zoomBy(factor: number, at: Point): void {
    this.set((rules, view) => zoomAround(rules, view, factor, at));
  }
  /** For buttons and keys. */
  animateBy(factor: number, at: Point = CENTER): void {
    const rules = this.rules();
    if (rules) this.animate(zoomAround(rules, this.view, factor, at));
  }
  toggle(at: Point = CENTER): void {
    if (this.scale.value > 1.01) this.animate(CENTER);
    else this.animateBy(TAP_SCALE, at);
  }
  panBy(by: Point): void {
    const rules = this.rules();
    const { scale, x, y } = this.view;
    if (rules) this.animate(keepOnScreen(rules, { scale, x: x + by.x, y: y + by.y }));
  }
  /** For another picture, or another size of the screen. */
  reset(): void {
    this.write(CENTER);
  }
  /** A finger on a picture that slides holds it. */
  hold(): void {
    this.x.stop();
    this.y.stop();
  }

  private set(change: (rules: ZoomRules, view: ZoomView) => ZoomView): void {
    const rules = this.rules();
    if (rules) this.write(change(rules, this.view));
  }
  private write(view: ZoomView): void {
    this.withoutBounds();
    this.scale.snapTo(view.scale);
    this.x.snapTo(view.x);
    this.y.snapTo(view.y);
  }
  private animate(view: ZoomView): void {
    this.withoutBounds();
    // One curve for all three, so the point under the finger stays there on the way.
    const animationSpec = tween(250);
    void this.scale.animateTo(view.scale, { animationSpec });
    void this.x.animateTo(view.x, { animationSpec });
    void this.y.animateTo(view.y, { animationSpec });
  }
  private withoutBounds(): void {
    this.x.updateBounds();
    this.y.updateBounds();
  }
}

export const PAGE_SPRING = spring({ stiffness: 400, visibilityThreshold: 0.001 });
