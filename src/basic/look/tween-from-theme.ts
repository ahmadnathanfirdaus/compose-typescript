import { tween } from "../../animation/specs.ts";
import type { AnimationSpec } from "../../animation/types.ts";

const valueOf = (style: CSSStyleDeclaration, value: string): string => (value.startsWith("var(") ? style.getPropertyValue(value.slice("var(".length, -1)).trim() : value);

/**
 * An `animationSpec` from the `motion` of a theme: tweenFromTheme({ duration: theme.motion.fast, easing: theme.motion.standard }).
 * There they are CSS variables, while the browser's animation engine needs numbers. So a change of the theme around an element counts,
 * and one for less motion does too. `fallback` is for places without the variables, such as a test without styles.
 */
export const tweenFromTheme = (motion: { duration: string; easing: string }, fallback: { duration: string; easing: string } = { duration: "200ms", easing: "ease" }) =>
  (element: HTMLElement): AnimationSpec => {
    const style = getComputedStyle(element);
    const time = valueOf(style, motion.duration) || fallback.duration;
    const duration = parseFloat(time) * (time.endsWith("ms") ? 1 : 1000) || 0;
    return { ...tween(duration), timing: { duration, delay: 0, easing: valueOf(style, motion.easing) || fallback.easing } };
  };
