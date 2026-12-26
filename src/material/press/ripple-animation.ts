import { prefersReducedMotion } from "../../framework.ts";

/** While it is there, the element draws its ripple, see RIPPLE_CSS. */
export const SHOWN = "data-m-pressed";
const EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
const GROW_MS = 550;
const PULSE_MS = 2500;
const [FAINT, FULL] = [0.1, 0.3];

interface Circle {
  x: number;
  y: number;
  radius: number;
}
/** As large as an icon button, or up to the farthest corner from where the pointer is. */
const circleFrom = (element: Element, at?: { clientX: number; clientY: number }): Circle => {
  const { left, top, width, height } = element.getBoundingClientRect();
  if (!at) return { x: width / 2, y: height / 2, radius: Math.sqrt((2 * width ** 2 + height ** 2) / 3) / 2 };
  const [x, y] = [at.clientX - left, at.clientY - top];
  return { x, y, radius: Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 1 };
};
const clip = ({ x, y, radius }: Circle, scale: number): string => `circle(${radius * scale}px at ${x}px ${y}px)`;

/**
 * The ripple of one element, from the first press to the end. It is drawn by a pseudo-element, which costs nothing until then, and
 * which stays when what is inside the element is composed again.
 */
export class RippleAnimation {
  private running: Animation[] = [];

  constructor(private readonly element: Element) {}

  private play(frames: Keyframe[], options: KeyframeAnimationOptions): Animation {
    const animation = this.element.animate(frames, { fill: "forwards", easing: EASE, ...options, pseudoElement: "::before" });
    // cancel() rejects this promise.
    animation.finished?.catch(() => {});
    this.running.push(animation);
    return animation;
  }
  private start(): boolean {
    this.stop();
    if (typeof this.element.animate !== "function" || prefersReducedMotion()) return false;
    this.element.setAttribute(SHOWN, "");
    return true;
  }

  /** From the pointer, or from the middle. */
  press(at?: { clientX: number; clientY: number }): void {
    const circle = circleFrom(this.element, at);
    if (this.start()) this.play([{ clipPath: clip(circle, 0), opacity: FAINT }, { clipPath: clip(circle, 1), opacity: FULL }], { duration: GROW_MS });
  }
  /** While people are on it with the keyboard. */
  pulse(): void {
    const circle = circleFrom(this.element);
    if (!this.start()) return;
    this.play([{ clipPath: clip(circle, 0), opacity: FAINT }, { clipPath: clip(circle, 1), opacity: FULL }], { duration: 200 });
    this.play([{ clipPath: clip(circle, 1) }, { clipPath: clip(circle, 0.92) }, { clipPath: clip(circle, 1) }], { duration: PULSE_MS, delay: 200, iterations: Infinity });
  }
  /** Fades while it may still grow. */
  release(onGone?: () => void): void {
    if (!this.running.length) return;
    const { opacity } = getComputedStyle(this.element, "::before");
    this.play([{ opacity: opacity || FULL }, { opacity: 0 }], { duration: GROW_MS }).onfinish = () => {
      this.stop();
      onGone?.();
    };
  }
  stop(): void {
    for (const animation of this.running) animation.cancel();
    this.running = [];
    this.element.removeAttribute(SHOWN);
  }
}
