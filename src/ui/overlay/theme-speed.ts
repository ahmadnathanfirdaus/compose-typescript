import type { ElementAnimationSpec } from "../../framework.ts";
import { tweenFromTheme } from "../../building-blocks/index.ts";
import { Motion } from "../theme/theme.ts";

export type Speed = "fast" | "medium" | "slow";
/** Where nothing has the variables, such as in a test without styles. */
const FALLBACK = { fast: "140ms", medium: "180ms", slow: "300ms", standard: "cubic-bezier(0.2, 0, 0, 1)" };

const specOf = (speed: Speed) => tweenFromTheme({ duration: Motion[speed], easing: Motion.standard }, { duration: FALLBACK[speed], easing: FALLBACK.standard });

const SPEEDS = { fast: specOf("fast"), medium: specOf("medium"), slow: specOf("slow") };
/** The durations of the theme are CSS variables, while the browser's animation engine needs numbers. */
export const themeSpeed = (speed: Speed) => SPEEDS[speed];

/** For components in which something opens, closes, or comes and goes. */
export interface Animated {
  /** How it moves. The speed of the theme by default, see `Motion`. null switches the animation off. */
  animationSpec?: ElementAnimationSpec | null;
}
export const motionOf = ({ animationSpec }: Animated, speed: Speed): ElementAnimationSpec | null => (animationSpec === undefined ? themeSpeed(speed) : animationSpec);
