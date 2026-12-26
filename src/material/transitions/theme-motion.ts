import { type AnimationSpec, tween } from "../../framework.ts";
import { tweenFromTheme } from "../../building-blocks/index.ts";
import { Transitions, type Duration, type EasingName } from "../theme/theme.ts";

/** Where nothing has the variables, such as in a test without styles. */
const FALLBACK = { duration: "225ms", easing: "cubic-bezier(0.4, 0, 0.2, 1)" };

/** Internal: an `animationSpec` with a duration and a curve of the theme around the element, for whatever opens and closes. */
export const themeMotion = (duration: Duration, easing: EasingName = "easeInOut"): ((element: HTMLElement) => AnimationSpec) =>
  tweenFromTheme({ duration: Transitions[duration], easing: Transitions[easing] }, FALLBACK);

const COMES = themeMotion("enteringScreen");
const GOES = themeMotion("leavingScreen");
/** Internal: for overlays, which take one `animationSpec` for both ways. What leaves is inert already. */
export const screenMotion = (element: HTMLElement): AnimationSpec => (element.closest("[inert]") ? GOES : COMES)(element);

/** How long it takes in ms, or for each way. */
export type Timeout = number | { readonly enter?: number; readonly exit?: number };
/** A CSS easing, or one for each way. */
export type TimeoutEasing = string | { readonly enter?: string; readonly exit?: string };
export interface MotionOptions {
  /** How long it takes in ms, or `{ enter, exit }` for each way. Default: what the theme says */
  timeout?: Timeout;
  /** A CSS easing, or `{ enter, exit }`. Default: what the theme says */
  easing?: TimeoutEasing;
}
export type Way = "enter" | "exit";
const pick = <T extends string | number>(value: T | { readonly enter?: T; readonly exit?: T } | undefined, way: Way): T | undefined => (typeof value === "object" ? value[way] : value);

/** Internal: what the options say, and for the rest what the theme says. */
export const motionFor = ({ timeout, easing }: MotionOptions, way: Way, duration: Duration, curve?: EasingName) => {
  const usual = themeMotion(duration, curve);
  return (element: HTMLElement): AnimationSpec => {
    const { timing } = usual(element);
    const time = pick(timeout, way) ?? timing!.duration;
    return { ...tween(time), timing: { duration: time, delay: 0, easing: pick(easing, way) ?? timing!.easing } };
  };
};

/** Longer for something higher, but not by as much. From the default theme of Material UI. */
export const durationForHeight = (height: number): number => {
  const part = height / 36;
  return height ? Math.min(Math.round((4 + 15 * part ** 0.25 + part / 5) * 10), 3000) : 0;
};
