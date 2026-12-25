/** Read when an animation starts, never while composing: the exported HTML cannot know the setting. */
export const prefersReducedMotion = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
