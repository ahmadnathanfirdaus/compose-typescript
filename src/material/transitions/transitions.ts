import {
  CompositionLocalProvider, ExpandableContent, fadeIn, fadeOut, scaleIn, scaleOut, slideIn, slideOut, type AnimationSpec, type Content, type WithModifier, type WithTag,
} from "../../framework.ts";
import { LocalList } from "../list/local-list.ts";
import { durationForHeight, motionFor, type MotionOptions, type Way } from "./theme-motion.ts";
import { MovingContent, type TransitionProps } from "./moving-content.ts";

const usualDuration = (way: Way) => (way === "enter" ? "enteringScreen" : "leavingScreen");

export interface FadeProps extends TransitionProps {}
/** Fades in while `open`, and out before it leaves the page: `Fade(isShown, () => Photo())`. */
export const Fade = (open: boolean, content: Content, p: FadeProps = {}): void => {
  MovingContent(open, content, p, {
    enter: (_, animationSpec) => fadeIn({ animationSpec }), exit: (_, animationSpec) => fadeOut({ animationSpec }), specOf: (way) => motionFor(p, way, usualDuration(way)),
  });
};

export interface GrowProps extends WithModifier, Omit<MotionOptions, "timeout"> {
  /** In ms. "auto" depends on the height. Default: "auto" */
  timeout?: MotionOptions["timeout"] | "auto";
  /** The point it grows from, in CSS: "top left". Default: "center" */
  transformOrigin?: string;
}
const GROWN_FROM = 0.75;
/** Fades in and grows a little, from the middle or from `transformOrigin`. */
export const Grow = (open: boolean, content: Content, p: GrowProps = {}): void => {
  const { transformOrigin, timeout = "auto", easing } = p;
  /** The size is there after two thirds of the time. `spec` is not copied, because that would read it too early. */
  const sized = (spec: AnimationSpec): AnimationSpec => ({
    valueAt: spec.valueAt, durationOf: spec.durationOf, get timing() { const timing = spec.timing!; return { ...timing, duration: timing.duration * 0.666 }; },
  });
  MovingContent(open, content, p, {
    enter: (_, spec) => fadeIn({ animationSpec: spec }).plus(scaleIn({ initialScale: GROWN_FROM, transformOrigin, animationSpec: sized(spec) })),
    exit: (_, spec) => fadeOut({ animationSpec: spec }).plus(scaleOut({ targetScale: GROWN_FROM, transformOrigin, animationSpec: spec })),
    specOf: (way) => (element) => motionFor({ easing, timeout: timeout === "auto" ? durationForHeight(element.clientHeight) : timeout }, way, usualDuration(way))(element),
  });
};

export interface ZoomProps extends TransitionProps {}
/** Grows out of nothing in the middle, for a floating button. */
export const Zoom = (open: boolean, content: Content, p: ZoomProps = {}): void => {
  MovingContent(open, content, p, {
    enter: (_, animationSpec) => scaleIn({ animationSpec }), exit: (_, animationSpec) => scaleOut({ animationSpec }), specOf: (way) => motionFor(p, way, usualDuration(way)),
  });
};

export interface SlideProps extends TransitionProps {
  /** Where it moves to while it comes in: "up" comes from the bottom edge. Default: "down" */
  direction?: "up" | "down" | "left" | "right";
  /** Slides out of this element instead of out of the window. Give that one `overflow: hidden`. */
  container?: () => HTMLElement | null;
}
/** How far it is from its place to just outside of the window or the container. */
const wayOut = (element: HTMLElement, { direction = "down", container }: SlideProps): { x: number; y: number } => {
  const around = container?.()?.getBoundingClientRect() ?? { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
  const { left, top, right, bottom } = element.getBoundingClientRect();
  if (direction === "left") return { x: around.right - left, y: 0 };
  if (direction === "right") return { x: around.left - right, y: 0 };
  return { x: 0, y: direction === "up" ? around.bottom - top : around.top - bottom };
};
/** Slides in from an edge of the window, and out again. */
export const Slide = (open: boolean, content: Content, p: SlideProps = {}): void => {
  MovingContent(open, content, p, {
    enter: (element, animationSpec) => slideIn(() => wayOut(element(), p), { animationSpec }),
    exit: (element, animationSpec) => slideOut(() => wayOut(element(), p), { animationSpec }),
    specOf: (way) => motionFor(p, way, usualDuration(way), way === "enter" ? "easeOut" : "sharp"),
  });
};

export interface CollapseProps extends WithTag, Omit<MotionOptions, "timeout"> {
  /** In ms. "auto" depends on the height. Default: 300 */
  timeout?: number | "auto";
  /** A CSS easing. Default: that of the theme */
  easing?: string;
  /** "horizontal" gets narrower instead of lower. Default: "vertical" */
  orientation?: "vertical" | "horizontal";
}
/**
 * Grows into its place and shrinks out of it, so what is below moves along: `Collapse(isOpen, () => Details())`. Directly inside of a
 * List it is an item, for the list that opens below another item.
 */
export const Collapse = (open: boolean, content: Content, p: CollapseProps = {}): void => {
  const { timeout, easing, orientation, modifier } = p;
  const list = LocalList.current;
  const inside = list.holdsItems ? () => CompositionLocalProvider([LocalList.provides({ ...list, holdsItems: false })], content) : content;
  ExpandableContent(open, inside, {
    as: p.as ?? (list.holdsItems ? "li" : "div"), modifier, axis: orientation,
    animationSpec: (element) => motionFor({ easing, timeout: timeout === "auto" ? durationForHeight(element.clientHeight) : timeout }, "enter", "standard")(element),
  });
};
