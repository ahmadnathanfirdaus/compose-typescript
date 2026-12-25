import { cssTimingOf, supportedEasing } from "../css-timing.ts";
import type { AnimationSpec } from "../types.ts";
import { boundsOf, paintedBounds, type Bounds } from "./geometry.ts";
import { copyOf, inheritedStyles, setStyles } from "./top-layer.ts";

export type SharedContent = "same" | "different";
export type SharedResize = "scale" | "remeasure";

/** What has to be known about an element after it is gone. */
export interface Snapshot {
  element: HTMLElement;
  bounds: Bounds;
  radius: string;
  inherited: Record<string, string>;
  /** An inline element has no width of its own, so its copy is a block. */
  isInline: boolean;
}

export interface FlightOptions {
  animationSpec: AnimationSpec;
  content: SharedContent;
  resize: SharedResize;
  zIndex: number;
}

/** Browsers pause animations in hidden tabs, so nothing waits for one much longer than it lasts. */
const GRACE_MS = 100;
/** A large picture may still be loading. Until then the small one stays, but not forever. */
const LOADING_MS = 1000;

const RADII = ["border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius"];
export const radiusOf = (style: CSSStyleDeclaration): string => RADII.map((name) => (style.getPropertyValue(name) || "0px").split(" ")[0]).join(" ");

const isPicture = (element: Element): element is HTMLImageElement | HTMLVideoElement => element.localName === "img" || element.localName === "video";
const naturalSize = (element: HTMLImageElement | HTMLVideoElement) =>
  "naturalWidth" in element ? { width: element.naturalWidth, height: element.naturalHeight } : { width: element.videoWidth, height: element.videoHeight };

const visibleBounds = (element: HTMLElement, style: CSSStyleDeclaration): Bounds => {
  const box = boundsOf(element);
  return isPicture(element) ? paintedBounds(box, naturalSize(element), style.objectFit) : box;
};

/**
 * Runs `read` as if the enter animations around the element had ended. Otherwise something would fly to where the
 * element is now, on its way in, and not to where it is going to be.
 */
export const atRest = <T>(element: Element, read: () => T): T => {
  const restore: (() => void)[] = [];
  for (let e: Element | null = element; e; e = e.parentElement) {
    for (const animation of e.getAnimations?.() ?? []) {
      if (animation.playState !== "running") continue;
      const end = Number(animation.effect?.getComputedTiming().endTime);
      const now = animation.currentTime;
      if (!Number.isFinite(end) || end <= 0 || typeof now !== "number") continue;
      // Just before the end: reaching it would finish the animation for real.
      animation.currentTime = end - 0.01;
      restore.push(() => { animation.currentTime = now; });
    }
  }
  try {
    return read();
  } finally {
    for (const undo of restore) undo();
  }
};

export const snapshotOf = (element: HTMLElement): Snapshot => {
  const style = getComputedStyle(element);
  const bounds = visibleBounds(element, style);
  const isCropped = bounds.width < element.offsetWidth - 1 || bounds.height < element.offsetHeight - 1;
  // A picture with room around it does not reach the corners of its box.
  return { element, bounds, radius: isPicture(element) && isCropped ? "0px" : radiusOf(style), inherited: inheritedStyles(element), isInline: style.display === "inline" };
};

/** One element on its way from its old place to its new one, drawn as a copy in the top layer. */
export class SharedFlight {
  private readonly outer = document.createElement("div");
  private readonly box = document.createElement("div");
  private readonly entering: HTMLElement;
  private readonly animations: Animation[] = [];
  private readonly controller = new AbortController();
  private readonly timers: ReturnType<typeof setTimeout>[] = [];
  private ended = false;

  constructor(
    layer: HTMLElement, from: Snapshot, private readonly to: Snapshot, options: FlightOptions,
    /** Of the new content. Above 0 when this takes over from a flight that showed it already. */
    opacity: number, private readonly onEnd: () => void,
  ) {
    const { outer, box } = this;
    const { duration, delay, easing } = cssTimingOf(options.animationSpec);
    const timing: KeyframeAnimationOptions = { duration, delay, easing: supportedEasing(easing), fill: "both" };
    setStyles(outer, { position: "absolute", left: "0", top: "0", "z-index": String(options.zIndex) });
    setStyles(box, { position: "absolute", left: "0", top: "0", overflow: "clip" });
    outer.append(box);
    layer.append(outer);

    const isSame = options.content === "same";
    const leaving = this.addContent(from, from, options, timing);
    this.entering = this.addContent(to, from, options, timing);

    const moving = this.run(box, [frameOf(from), frameOf(to)], timing);
    this.hold(to.element, duration + delay);
    const reveal = () => {
      if (this.ended) return;
      // Pictures of the same thing change over early; other content while it moves.
      const fade = { ...timing, duration: Math.max(1, duration * (isSame ? 0.4 : 0.8)) };
      this.run(this.entering, [{ opacity }, { opacity: 1 }], fade);
      if (!isSame) this.run(leaving, [{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], fade);
    };
    const arriving = to.element;
    const isLoading = arriving instanceof HTMLImageElement && !arriving.complete;
    if (isLoading) {
      this.entering.style.opacity = "0";
      for (const type of ["load", "error"]) arriving.addEventListener(type, reveal, { once: true, signal: this.controller.signal });
    } else reveal();

    const finish = () => {
      if (!isLoading || (arriving as HTMLImageElement).complete) return this.end();
      for (const type of ["load", "error"]) arriving.addEventListener(type, () => this.end(), { once: true, signal: this.controller.signal });
      this.timers.push(setTimeout(() => this.end(), LOADING_MS));
    };
    moving.onfinish = finish;
    this.timers.push(setTimeout(finish, duration + delay + GRACE_MS));
    this.followPage();
  }

  /** What is on screen now, so another flight can start from here. */
  now(): { bounds: Bounds; radius: string; opacity: number } {
    return { bounds: boundsOf(this.box), radius: radiusOf(getComputedStyle(this.box)), opacity: Number(getComputedStyle(this.entering).opacity) || 0 };
  }

  get target(): HTMLElement { return this.to.element; }

  end(): void {
    if (this.ended) return;
    this.ended = true;
    this.controller.abort();
    for (const timer of this.timers) clearTimeout(timer);
    for (const animation of this.animations) animation.cancel();
    this.outer.remove();
    this.onEnd();
  }

  private run(element: HTMLElement, frames: Keyframe[], timing: KeyframeAnimationOptions): Animation {
    const animation = element.animate(frames, timing);
    animation.finished?.catch(() => {});
    this.animations.push(animation);
    return animation;
  }

  /** The real element is there already and works; it is only not seen yet. */
  private hold(element: HTMLElement, duration: number): void {
    this.run(element, [{ opacity: 0 }, { opacity: 0 }], { duration: duration + LOADING_MS + GRACE_MS, fill: "both" });
  }

  private addContent(shown: Snapshot, from: Snapshot, options: FlightOptions, timing: KeyframeAnimationOptions): HTMLElement {
    const { width, height } = shown.bounds;
    const frame = document.createElement("div");
    const copy = copyOf(shown.element);
    const isRemeasured = isPicture(shown.element) || options.resize === "remeasure";
    setStyles(frame, {
      ...shown.inherited, position: "absolute", left: "0", top: "0", "transform-origin": "0 0",
      width: isRemeasured ? "100%" : `${width}px`, height: isRemeasured ? "100%" : `${height}px`,
    });
    setStyles(copy, { width: "100%", height: "100%", "border-radius": "0", ...(isPicture(shown.element) && { "object-fit": "cover" }), ...(shown.isInline && { display: "block" }) });
    frame.append(copy);
    this.box.append(frame);
    // As wide as the box at every moment, so text grows along instead of being squeezed.
    if (!isRemeasured && width) {
      this.run(frame, [{ transform: `scale(${from.bounds.width / width})` }, { transform: `scale(${this.to.bounds.width / width})` }], timing);
    }
    return frame;
  }

  /** The copy is fixed to the screen, so it has to move along when the page scrolls below it. */
  private followPage(): void {
    const { signal } = this.controller;
    const follow = () => {
      const { x, y } = atRest(this.to.element, () => visibleBounds(this.to.element, getComputedStyle(this.to.element)));
      this.outer.style.translate = `${x - this.to.bounds.x}px ${y - this.to.bounds.y}px`;
    };
    window.addEventListener("scroll", follow, { signal, capture: true, passive: true });
    window.addEventListener("resize", follow, { signal });
  }
}

const frameOf = ({ bounds, radius }: Snapshot): Keyframe => ({
  translate: `${bounds.x}px ${bounds.y}px`, width: `${bounds.width}px`, height: `${bounds.height}px`, borderRadius: radius,
});
