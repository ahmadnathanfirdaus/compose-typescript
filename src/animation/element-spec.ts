import { prefersReducedMotion } from "./reduced-motion.ts";
import { tween } from "./specs.ts";
import type { AnimationSpec } from "./types.ts";

/** How something moves. A function gets the element, e.g. to read the CSS variables of a theme. */
export type ElementAnimationSpec = AnimationSpec | ((element: HTMLElement) => AnimationSpec);

const DEFAULT = tween(200);
export const specFor = (element: HTMLElement, spec?: ElementAnimationSpec | null): AnimationSpec => (typeof spec === "function" ? spec(element) : spec ?? DEFAULT);

/** Whether something may move now. Not for the first composition: exported HTML cannot know. */
export const canMove = (spec: ElementAnimationSpec | null | undefined): boolean =>
  spec !== null && typeof globalThis.Element?.prototype.animate === "function" && !prefersReducedMotion();
