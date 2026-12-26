import { tween, type AnimationSpec } from "../../framework.ts";
import { Motion } from "../theme/theme.ts";

export type Speed = "fast" | "medium" | "slow";
/** Where nothing has the variables, such as in a test without styles. */
const FALLBACK = { fast: "150ms", medium: "250ms", slow: "400ms", standard: "cubic-bezier(0.2, 0, 0, 1)" };

/** The durations of the theme are CSS variables, while the browser's animation engine needs numbers. */
export const themeSpeed = (speed: Speed) => (element: HTMLElement): AnimationSpec => {
  const style = getComputedStyle(element);
  const read = (name: "standard" | Speed) => style.getPropertyValue(Motion[name].slice("var(".length, -1)).trim() || FALLBACK[name];
  const time = read(speed);
  const duration = parseFloat(time) * (time.endsWith("ms") ? 1 : 1000) || 0;
  return { ...tween(duration), timing: { duration, delay: 0, easing: read("standard") } };
};
