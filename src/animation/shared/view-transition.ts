import { widgetCss } from "../../style/css-registry.ts";
import { cssTimingOf, supportedEasing } from "../css-timing.ts";
import type { AnimationSpec } from "../types.ts";
import type { Bounds } from "./geometry.ts";
import { radiusOf } from "./shared-flight.ts";
import { setStyles } from "./top-layer.ts";

/** Call it while composing whatever uses ViewTransitionRun. */
export const useViewTransitionCss = widgetCss("view-transition", [
  // The page below stays usable while it moves.
  `::view-transition{pointer-events:none}`,
  // Set while ViewTransitionRun is busy. Otherwise these are the values every browser has by itself.
  `::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation-duration:var(--k-shared-duration,.25s);` +
    `animation-delay:var(--k-shared-delay,0s);animation-timing-function:var(--k-shared-easing,ease)}`,
  `::view-transition-group(.k-shared){overflow:clip}`,
  // Both pictures keep their own proportions while the box around them changes.
  `::view-transition-old(.k-shared),::view-transition-new(.k-shared){width:100%;height:100%;object-fit:cover;overflow:clip}`,
]);

export const hasViewTransitions = (): boolean => typeof document.startViewTransition === "function";

/** "matrix(a, b, c, d, x, y)", which is how browsers report the place of a group. */
export const placeOfMatrix = (transform: string): { x: number; y: number } => {
  const numbers = transform.match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number) ?? [];
  return numbers.length === 6 ? { x: numbers[4], y: numbers[5] } : { x: 0, y: 0 };
};

let names = 0;
let running = 0;
/** The browser is fading the whole page already, so nothing else has to. */
export const isInViewTransition = (): boolean => running > 0;

/** One change made through document.startViewTransition(). Names are only on the elements for as long as it runs. */
export class ViewTransitionRun<K> {
  private readonly named = new Map<K, string>();
  private readonly elements = new Set<HTMLElement>();
  private transition: ViewTransition | null = null;
  private updated = false;
  private update: () => void = () => {};

  constructor(private readonly spec: AnimationSpec) {}

  /** `elements` is asked twice: before the change and after it. */
  start(elements: () => (readonly [K, HTMLElement])[], change: () => void, onEnd: () => void): void {
    const radii = new Map<string, string[]>();
    const name = (key: K, element: HTMLElement) => {
      const own = this.named.get(key) ?? `k-shared-${++names}`;
      this.named.set(key, own);
      this.elements.add(element);
      element.style.setProperty("view-transition-name", own);
      element.style.setProperty("view-transition-class", "k-shared");
      radii.set(own, [...(radii.get(own) ?? []), radiusOf(getComputedStyle(element))]);
    };
    for (const [key, element] of elements()) name(key, element);
    this.update = () => {
      if (this.updated) return;
      this.updated = true;
      this.removeNames();
      change();
      for (const [key, element] of elements()) if (this.named.has(key)) name(key, element);
    };
    const { duration, delay, easing: wanted } = cssTimingOf(this.spec);
    const easing = supportedEasing(wanted);
    const root = document.documentElement;
    setStyles(root, { "--k-shared-duration": `${duration}ms`, "--k-shared-delay": `${delay}ms`, "--k-shared-easing": easing });
    running++;
    const transition = document.startViewTransition(() => this.update());
    this.transition = transition;
    transition.ready.then(() => {
      for (const [own, [from, to = from]] of radii) {
        root.animate([{ borderRadius: from }, { borderRadius: to }], { duration, delay, easing, fill: "both", pseudoElement: `::view-transition-group(${own})` });
      }
    }, () => {}); // skipped, for example because the tab is hidden: the change itself has been made
    transition.updateCallbackDone.catch(() => {});
    transition.finished.catch(() => {}).then(() => {
      running--;
      this.removeNames();
      for (const name of ["duration", "delay", "easing"]) root.style.removeProperty(`--k-shared-${name}`);
      onEnd();
    });
  }

  /** Ends it early and gives the places its elements had at that moment. */
  stop(): Map<K, { bounds: Bounds; radius: string }> {
    const places = new Map<K, { bounds: Bounds; radius: string }>();
    // A second change can come before the browser has got to the first one.
    if (!this.updated) this.update();
    else {
      for (const [key, name] of this.named) {
        const style = getComputedStyle(document.documentElement, `::view-transition-group(${name})`);
        const [width, height] = [parseFloat(style.width), parseFloat(style.height)];
        if (width > 0 && height > 0) places.set(key, { bounds: { ...placeOfMatrix(style.transform), width, height }, radius: radiusOf(style) });
      }
    }
    this.transition?.skipTransition();
    this.removeNames();
    return places;
  }

  private removeNames(): void {
    for (const { style } of this.elements) {
      style.removeProperty("view-transition-name");
      style.removeProperty("view-transition-class");
    }
    this.elements.clear();
  }
}
