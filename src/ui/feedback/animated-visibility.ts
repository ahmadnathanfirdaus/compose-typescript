import { LocalContentVisible } from "../../animation/content-visible.ts";
import { CubicBezierEasing } from "../../animation/easing.ts";
import { fadeIn, fadeOut, slideInVertically, slideOutVertically, type EnterTransition, type ExitTransition } from "../../animation/enter-exit.ts";
import { PresenceAnimator } from "../../animation/presence-animator.ts";
import { spring, Spring, tween } from "../../animation/specs.ts";
import type { AnimationSpec } from "../../animation/types.ts";
import type { Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider } from "../../runtime/composition-local.ts";
import { LaunchedEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Element, type WithModifier } from "../element.ts";

export interface AnimatedVisibilityProps extends WithModifier {
  /** e.g. fadeIn().plus(expandVertically()). A short fade from slightly below by default. */
  enter?: EnterTransition;
  exit?: ExitTransition;
  /** For the effects in `enter` and `exit` that do not set their own. */
  animationSpec?: AnimationSpec;
  /** Shown in the Animations panel of the browser's developer tools. */
  label?: string;
}

const slightlyBelow = () => 8;
const defaultEnter = fadeIn().plus(slideInVertically(slightlyBelow));
const defaultExit = fadeOut().plus(slideOutVertically(slightlyBelow));
const defaultEnterSpec = tween(180, { easing: CubicBezierEasing(0, 0, 0.58, 1) });
const defaultExitSpec = tween(180, { easing: CubicBezierEasing(0.42, 0, 1, 1) });
const customSpec = spring({ stiffness: Spring.StiffnessMediumLow });

/**
 * Animates in and out. The content is only removed after the exit animation ends. Until then it cannot be clicked or
 * focused, and screen readers skip it. A change midway continues from what is on screen.
 */
export const AnimatedVisibility = (visible: boolean, content: Content, p: AnimatedVisibilityProps = {}): void => {
  const present = remember(() => mutableStateOf(visible));
  const animator = remember(() => new PresenceAnimator(p.label));
  // What is there from the start is not animated.
  const settled = remember(() => ({ visible }));
  const latest = rememberUpdatedState(p);
  const ref = rememberElementRef();

  if (visible || present.value) {
    Element("div", { ref, modifier: p.modifier, attrs: { inert: !visible } }, () => CompositionLocalProvider([LocalContentVisible.provides(visible)], content));
  }

  LaunchedEffect(visible, async ({ signal }) => {
    if (visible) present.value = true;
    if (settled.visible === visible) return;
    settled.visible = visible;
    const element = ref.current;
    const { enter, exit, animationSpec } = latest.value;
    if (visible) {
      if (element) animator.enter(element, enter ?? defaultEnter, animationSpec ?? (enter ? customSpec : defaultEnterSpec));
      return;
    }
    if (element) await animator.exit(element, exit ?? defaultExit, animationSpec ?? (exit ? customSpec : defaultExitSpec));
    if (!signal.aborted) present.value = false;
  });
};
