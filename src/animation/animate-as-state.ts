import { key } from "../runtime/composer.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../runtime/remember.ts";
import type { State } from "../runtime/state.ts";
import { Animatable, isSameValue } from "./animatable.ts";
import { colorConverter, FloatConverter, IntConverter, type TwoWayConverter } from "./converters.ts";
import { spring } from "./specs.ts";
import type { AnimationSpec } from "./types.ts";

export interface AnimateAsStateProps<T> {
  animationSpec?: AnimationSpec;
  /**
   * Tells this animation apart from others in the same composable. Without one they are matched by order, so give one
   * to an animation that is only there some of the time.
   */
  label?: string;
  /** Not called when the target changes midway. */
  finishedListener?: (value: T) => void;
}

/** Lets a transition know when one of its values moves. */
export interface AnimationTracker {
  started(token: object): void;
  ended(token: object): void;
}

export const withLabel = <T>(label: string | undefined, content: () => T): T =>
  label === undefined ? content() : key(label, content);

/** The first target is taken as is, which is also what the exported HTML shows. */
export const rememberAnimatedValue = <T>(
  targetValue: T, converter: TwoWayConverter<T>, specOf: () => AnimationSpec, finished?: (value: T) => void, tracker?: AnimationTracker,
): State<T> => {
  const animatable = remember(converter, () => new Animatable(targetValue, converter));
  const latest = rememberUpdatedState({ specOf, finished });
  const target = remember(converter, () => ({ value: targetValue }));
  // Inline objects are new on every run, but only different numbers start an animation.
  if (!isSameValue(converter, target.value, targetValue)) target.value = targetValue;

  DisposableEffect(animatable, () => () => {
    animatable.stop();
    tracker?.ended(animatable);
  });
  DisposableEffect(target.value, () => {
    if (isSameValue(converter, animatable.targetValue, targetValue)) return;
    tracker?.started(animatable);
    void animatable.animateTo(targetValue, { animationSpec: latest.value.specOf() }).then(({ endReason, value }) => {
      if (endReason === "Interrupted") return;
      tracker?.ended(animatable);
      latest.value.finished?.(value);
    });
  });
  return animatable.asState();
};

/**
 * Animates to `targetValue` whenever it changes; a change midway continues from the current value and speed.
 *
 *   const lift = animateFloatAsState(selected ? -8 : 0);
 *   Box({ modifier: Modifier.graphicsLayer(() => ({ translationY: lift.value })) }, ...);
 *
 * Read the value inside the lambda of Modifier.graphicsLayer() or animatedStyle(). Reading it while composing works,
 * but reruns the composable on every frame, and Modifier methods such as alpha() would add a CSS class per frame.
 */
export const animateValueAsState = <T>(targetValue: T, converter: TwoWayConverter<T>, p: AnimateAsStateProps<T> = {}): State<T> =>
  withLabel(p.label, () => rememberAnimatedValue(targetValue, converter, () => p.animationSpec ?? spring(), p.finishedListener));

export const animateFloatAsState = (targetValue: number, p: AnimateAsStateProps<number> = {}): State<number> =>
  animateValueAsState(targetValue, FloatConverter, p);

/** A number of pixels. */
export const animateDpAsState = (targetValue: number, p: AnimateAsStateProps<number> = {}): State<number> =>
  animateValueAsState(targetValue, FloatConverter, { ...p, animationSpec: p.animationSpec ?? spring({ visibilityThreshold: 0.1 }) });

export const animateIntAsState = (targetValue: number, p: AnimateAsStateProps<number> = {}): State<number> =>
  animateValueAsState(targetValue, IntConverter, { ...p, animationSpec: p.animationSpec ?? spring({ visibilityThreshold: 1 }) });

/** Any CSS color, including Colors.* and light-dark(). In between, the value is a color-mix() of the colors involved. */
export const animateColorAsState = (targetValue: string, p: AnimateAsStateProps<string> = {}): State<string> =>
  withLabel(p.label, () => {
    const converter = remember(colorConverter);
    return rememberAnimatedValue(targetValue, converter, () => p.animationSpec ?? spring(), p.finishedListener);
  });
