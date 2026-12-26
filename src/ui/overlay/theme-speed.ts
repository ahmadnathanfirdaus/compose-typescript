import { tween } from "../../animation/specs.ts";
import type { AnimationSpec } from "../../animation/types.ts";
import { defaultMotion } from "../../style/theme.ts";

export type Speed = "fast" | "medium" | "slow";

/** The durations of the theme are CSS variables, while the browser's animation engine needs numbers. */
export const themeSpeed = (speed: Speed) => (element: HTMLElement): AnimationSpec => {
  const style = getComputedStyle(element);
  const read = (name: "standard" | Speed) => style.getPropertyValue(`--k-motion-${name}`).trim() || defaultMotion[name];
  const time = read(speed);
  const duration = parseFloat(time) * (time.endsWith("ms") ? 1 : 1000) || 0;
  return { ...tween(duration), timing: { duration, delay: 0, easing: read("standard") } };
};
