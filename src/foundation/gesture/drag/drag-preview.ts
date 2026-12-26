import { cssTimingOf, supportedEasing } from "../../../animation/css-timing.ts";
import { boundsOf, isSameBounds, type Bounds } from "../../../animation/shared/geometry.ts";
import { copyOf, inheritedStyles, openTopLayer, setStyles } from "../../../animation/shared/top-layer.ts";
import { prefersReducedMotion } from "../../../animation/reduced-motion.ts";
import { tween } from "../../../animation/specs.ts";
import { DomHost } from "../../../host/dom.ts";
import { Composition, type Content } from "../../../runtime/composer.ts";
import type { PointerOffset } from "../../../style/modifier/pointer-input.ts";

const SETTLE = tween(200);
const GRACE_MS = 100;

/** Shows content of the app outside of the page. What it reads from CompositionLocals has the default value there. */
export const renderDetached = (container: HTMLElement, content: Content): (() => void) => {
  const composition = new Composition(new DomHost(container, false), container);
  composition.render(content);
  return () => composition.dispose();
};

/** What follows the pointer while something is dragged: a copy of the element, or content of the app. */
export class DragPreview {
  private readonly layer = openTopLayer();
  private readonly box = document.createElement("div");
  private readonly start: Bounds;
  private at: PointerOffset;
  private readonly dispose: (() => void) | undefined;
  private removed = false;

  constructor(source: HTMLElement, content?: Content) {
    this.start = boundsOf(source);
    this.at = { x: this.start.x, y: this.start.y };
    const { box } = this;
    const { width, height } = this.start;
    setStyles(box, {
      ...inheritedStyles(source), position: "absolute", left: "0", top: "0", ...(!content && { width: `${width}px`, height: `${height}px` }),
    });
    // For themes: "copy" is a picture of the element, "own" is content of the app.
    box.dataset.kDragPreview = content ? "own" : "copy";
    this.layer.element.append(box);
    if (content) this.dispose = renderDetached(box, content);
    else {
      const copy = copyOf(source);
      setStyles(copy, { width: "100%", height: "100%" });
      box.append(copy);
    }
    this.place();
  }

  /** `by` is the distance from where it was picked up. */
  moveBy(by: PointerOffset): void {
    this.at = { x: this.start.x + by.x, y: this.start.y + by.y };
    this.place();
  }
  moveTo(at: PointerOffset): void {
    this.at = at;
    this.place();
  }
  get bounds(): Bounds { return { ...this.start, ...this.at }; }

  /** Goes to where it was dropped, and disappears once it is there. */
  settle(to: Bounds | null, onGone?: () => void): void {
    const from = this.bounds;
    const gone = () => {
      if (this.removed) return;
      this.remove();
      onGone?.();
    };
    if (!to || isSameBounds(from, to) || prefersReducedMotion() || typeof this.box.animate !== "function") return gone();
    const { duration, easing } = cssTimingOf(SETTLE);
    const frame = (b: Bounds) => ({ translate: `${b.x}px ${b.y}px` });
    const animation = this.box.animate([frame(from), frame(to)], { duration, easing: supportedEasing(easing), fill: "forwards" });
    animation.finished?.catch(() => {});
    animation.onfinish = gone;
    setTimeout(gone, duration + GRACE_MS);
  }

  remove(): void {
    if (this.removed) return;
    this.removed = true;
    this.dispose?.();
    this.layer.close();
  }

  private place(): void {
    this.box.style.setProperty("translate", `${this.at.x}px ${this.at.y}px`);
  }
}
