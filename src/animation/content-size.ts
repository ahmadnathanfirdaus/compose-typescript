import { Modifier, type ModifierChain } from "../style/modifier.ts";
import { cssTimingOf, supportedEasing } from "./css-timing.ts";
import type { SizeTransform } from "./enter-exit.ts";
import { prefersReducedMotion } from "./reduced-motion.ts";
import { spring, Spring } from "./specs.ts";

export type AnimateContentSizeOptions = SizeTransform;

interface Size { width: number; height: number }
const isSame = (a: Size, b: Size): boolean => Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5;

/** null switches the animation off, but keeps following the size. */
const setup = (element: HTMLElement, read: () => SizeTransform | null): (() => void) | void => {
  if (typeof ResizeObserver === "undefined" || typeof element.animate !== "function") return;
  let last: Size | null = null;
  let parentWidth = 0;
  let running: { animation: Animation; goal: Size } | null = null;

  const measure = (): Size | null => {
    const { width, height } = getComputedStyle(element);
    // "auto" while the element is not displayed.
    const size = { width: parseFloat(width), height: parseFloat(height) };
    return Number.isNaN(size.width) || Number.isNaN(size.height) ? null : size;
  };

  const start = (from: Size, to: Size): boolean => {
    const options = read();
    if (!options || prefersReducedMotion()) return false;
    const { animationSpec = spring({ stiffness: Spring.StiffnessMediumLow }), clip = true } = options;
    const { duration, delay, easing } = cssTimingOf(animationSpec);
    const frame = (size: Size): Keyframe => ({
      // A side that stays the same keeps following the page.
      ...(Math.abs(from.width - to.width) >= 0.5 && { width: `${size.width}px` }),
      ...(Math.abs(from.height - to.height) >= 0.5 && { height: `${size.height}px` }),
      ...(clip && { overflow: "clip" }),
    });
    // Its own steps are not news, and browsers report an error when an observed element is resized from here.
    sizes.unobserve(element);
    const animation = element.animate([frame(from), frame(to)], { duration, delay, easing: supportedEasing(easing), fill: "backwards" });
    running = { animation, goal: to };
    contents.observe(element, { childList: true, characterData: true, subtree: true });
    animation.onfinish = () => {
      contents.disconnect();
      running = null;
      last = to;
      // Reports the size right away, which also catches content that grew without a DOM change, such as a loaded image.
      sizes.observe(element);
    };
    return true;
  };

  /** Runs after layout and before paint, so the new size is never shown before the animation starts. */
  const sizes = new ResizeObserver(() => {
    if (running) return;
    const [before, now] = [last, measure()];
    const widthBefore = parentWidth;
    last = now;
    parentWidth = element.parentElement?.clientWidth ?? 0;
    // A resized window or panel is followed directly. Only the content itself is animated.
    if (!before || !now || isSame(before, now) || parentWidth !== widthBefore) return;
    start(before, now);
  });

  const contents = new MutationObserver(() => {
    if (!running) return;
    const { animation, goal } = running;
    const effect = animation.effect as KeyframeEffect;
    const current = measure();
    // Detached for a moment, to see the size the content would have by itself.
    effect.target = null;
    const natural = measure();
    effect.target = element;
    if (!current || !natural || isSame(natural, goal)) return;
    contents.disconnect();
    animation.onfinish = null;
    animation.cancel();
    running = null;
    if (start(current, natural)) return;
    last = natural;
    sizes.observe(element);
  });

  sizes.observe(element);
  return () => {
    sizes.disconnect();
    contents.disconnect();
    running?.animation.cancel();
  };
};

/** For AnimatedContent, which decides per change. */
export const contentSizeModifier = (options: SizeTransform | null): ModifierChain =>
  Modifier.attach<SizeTransform | null>({ name: "animate-content-size", value: options, setup });

/**
 * Eases to the new size when the content changes size.
 *
 *   Column({ modifier: Modifier.padding(16).then(animateContentSize()) }, () => { ... if (expanded) Details(); });
 */
export const animateContentSize = (options: AnimateContentSizeOptions = {}): ModifierChain => contentSizeModifier(options);
