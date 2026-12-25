/*
 * Copyright 2018-2020 The Android Open Source Project
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * This file was changed for compose-typescript: translated from Kotlin (FloatAnimationSpec.kt, VectorizedAnimationSpec.kt, AnimationSpec.kt) to functions that animate one number, with time in ms. Keyframes may be fractions, and the speed is mirrored while a repetition runs backwards.
 */
import { cssTimingOf } from "./css-timing.ts";
import { FastOutSlowInEasing, LinearEasing } from "./easing.ts";
import { springDuration } from "./spring-estimation.ts";
import { springMotion } from "./spring-simulation.ts";
import type { AnimationSpec, CssTiming, Easing } from "./types.ts";

export const Spring = {
  StiffnessHigh: 10_000,
  StiffnessMedium: 1500,
  StiffnessMediumLow: 400,
  StiffnessLow: 200,
  StiffnessVeryLow: 50,
  DampingRatioHighBouncy: 0.2,
  DampingRatioMediumBouncy: 0.5,
  DampingRatioLowBouncy: 0.75,
  DampingRatioNoBouncy: 1,
  DefaultDisplacementThreshold: 0.01,
} as const;

const millis = (value: number, name: string): number => {
  if (!(value >= 0) || value === Infinity) throw new Error(`${name} has to be 0 or more, not ${value}.`);
  return value;
};
const lerp = (from: number, to: number, fraction: number): number => from + (to - from) * fraction;

export interface SpringOptions {
  /** 1 stops without bouncing, lower values bounce more. */
  dampingRatio?: number;
  stiffness?: number;
  /** The animation ends once it stays this close to its target. Use about 0.5 for pixels. */
  visibilityThreshold?: number;
}
/** Physical movement without a fixed duration. The best default, because it keeps its speed when the target changes midway. */
export const spring = ({
  dampingRatio = Spring.DampingRatioNoBouncy, stiffness = Spring.StiffnessMedium,
  visibilityThreshold = Spring.DefaultDisplacementThreshold,
}: SpringOptions = {}): AnimationSpec => {
  if (!(stiffness > 0)) throw new Error("The stiffness of a spring has to be above 0.");
  if (!(dampingRatio >= 0)) throw new Error("The dampingRatio of a spring cannot be negative.");
  if (!(visibilityThreshold > 0)) throw new Error("The visibilityThreshold of a spring has to be above 0.");
  let timing: CssTiming | undefined;
  return {
    valueAt: (elapsed, from, to, initialVelocity) => {
      const m = springMotion(stiffness, dampingRatio, from - to, initialVelocity, elapsed / 1000);
      return { value: m.displacement + to, velocity: m.velocity };
    },
    durationOf: (from, to, initialVelocity) =>
      springDuration(stiffness, dampingRatio, initialVelocity / visibilityThreshold, (from - to) / visibilityThreshold, 1),
    // CSS runs on progress 0..1, where the usual threshold would end a long slide with a visible jump.
    get timing() {
      return (timing ??= cssTimingOf(spring({ dampingRatio, stiffness, visibilityThreshold: 0.001 }), true));
    },
  };
};

/** For animations based on a curve: the speed is the change over the last ms. */
const withVelocity = (valueAt: (elapsed: number) => number, elapsed: number, initialVelocity: number) => {
  const value = valueAt(elapsed);
  return { value, velocity: elapsed <= 0 ? initialVelocity : (value - valueAt(elapsed - 1)) * 1000 };
};

export interface TweenOptions {
  delayMillis?: number;
  easing?: Easing;
}
/** A fixed duration along a curve. */
export const tween = (durationMillis = 300, { delayMillis = 0, easing = FastOutSlowInEasing }: TweenOptions = {}): AnimationSpec => {
  const duration = millis(durationMillis, "durationMillis");
  const delay = millis(delayMillis, "delayMillis");
  return {
    valueAt: (elapsed, from, to, initialVelocity) => withVelocity(
      (time) => lerp(from, to, duration === 0 ? 1 : easing(Math.min(1, Math.max(0, time) / duration))),
      Math.min(elapsed - delay, duration), initialVelocity,
    ),
    durationOf: () => delay + duration,
    ...(easing.css && { timing: { duration, delay, easing: easing.css } }),
  };
};

/** Jumps to the target after an optional delay. */
export const snap = (delayMillis = 0): AnimationSpec => {
  const delay = millis(delayMillis, "delayMillis");
  return {
    valueAt: (elapsed, from, to) => ({ value: elapsed < delay ? from : to, velocity: 0 }),
    durationOf: () => delay,
    timing: { duration: 0, delay, easing: "linear" },
  };
};

export interface Keyframe {
  /** Time in ms. */
  at: number;
  /** Part of the way to the target: 0 is the start, 1 the target. Works for every kind of value. */
  fraction?: number;
  /** A fixed value instead of `fraction`. Only for single numbers. */
  value?: number;
  /** The curve from this keyframe to the next one. Linear by default. */
  easing?: Easing;
}
export interface KeyframesOptions {
  durationMillis?: number;
  delayMillis?: number;
  frames: Keyframe[];
}
/** Passes through given values at given times. Starts at the current value and ends at the target unless told otherwise. */
export const keyframes = ({ durationMillis = 300, delayMillis = 0, frames }: KeyframesOptions): AnimationSpec => {
  const duration = millis(durationMillis, "durationMillis");
  const delay = millis(delayMillis, "delayMillis");
  const sorted = [...frames].sort((a, b) => a.at - b.at);
  for (const f of sorted) {
    if (!(f.at >= 0 && f.at <= duration)) throw new Error(`The keyframe at ${f.at} ms is outside the duration of ${duration} ms.`);
    if ((f.value === undefined) === (f.fraction === undefined)) throw new Error(`The keyframe at ${f.at} ms needs either value or fraction.`);
  }
  if (sorted[0]?.at !== 0) sorted.unshift({ at: 0, fraction: 0 });
  if (sorted.at(-1)!.at !== duration) sorted.push({ at: duration, fraction: 1 });
  return {
    absolute: sorted.some((f) => f.value !== undefined),
    valueAt: (elapsed, from, to, initialVelocity) => withVelocity((time) => {
      const valueOf = (f: Keyframe) => f.value ?? lerp(from, to, f.fraction!);
      const next = sorted.findIndex((f) => f.at > time);
      if (next < 0) return valueOf(sorted.at(-1)!);
      if (next === 0) return valueOf(sorted[0]);
      const [a, b] = [sorted[next - 1], sorted[next]];
      return lerp(valueOf(a), valueOf(b), (a.easing ?? LinearEasing)((time - a.at) / (b.at - a.at)));
    }, Math.min(elapsed - delay, duration), initialVelocity),
    durationOf: () => delay + duration,
  };
};

export const RepeatMode = {
  /** Every repetition starts from the beginning. */
  Restart: "restart",
  /** Every second repetition runs backwards. */
  Reverse: "reverse",
} as const;
export type RepeatMode = (typeof RepeatMode)[keyof typeof RepeatMode];

export interface RepeatOptions {
  repeatMode?: RepeatMode;
  /** Skips this many ms of the first repetition; a negative number waits first. Lets several animations run out of step. */
  initialStartOffset?: number;
}
const repeat = (iterations: number, animation: AnimationSpec, { repeatMode = "restart", initialStartOffset = 0 }: RepeatOptions): AnimationSpec => ({
  absolute: animation.absolute,
  valueAt: (elapsed, from, to, initialVelocity) => {
    const single = animation.durationOf(from, to, initialVelocity);
    if (single === Infinity) throw new Error("An infinite animation cannot be repeated.");
    const time = elapsed + initialStartOffset;
    if (time <= 0 || single === 0) return animation.valueAt(0, from, to, initialVelocity);
    const count = Math.min(Math.floor(time / single), iterations - 1);
    // Later repetitions start with the speed the first one ended with.
    const velocity = count === 0 ? initialVelocity : animation.valueAt(single, from, to, initialVelocity).velocity;
    if (repeatMode === "restart" || count % 2 === 0) return animation.valueAt(time - count * single, from, to, velocity);
    const mirrored = animation.valueAt((count + 1) * single - time, from, to, velocity);
    return { value: mirrored.value, velocity: -mirrored.velocity };
  },
  durationOf: (from, to, initialVelocity) =>
    Math.max(0, iterations * animation.durationOf(from, to, initialVelocity) - initialStartOffset),
});

/** With RepeatMode.Reverse, use an odd number of iterations. An even one ends at the start and then jumps to the target. */
export const repeatable = (iterations: number, animation: AnimationSpec, options: RepeatOptions = {}): AnimationSpec => {
  if (!Number.isInteger(iterations) || iterations < 1) throw new Error("iterations has to be a whole number of 1 or more.");
  return repeat(iterations, animation, options);
};

/** Never ends by itself: stop it, or use it with rememberInfiniteTransition(). */
export const infiniteRepeatable = (animation: AnimationSpec, options: RepeatOptions = {}): AnimationSpec => ({
  ...repeat(Infinity, animation, options),
  durationOf: (from, to, initialVelocity) => {
    if (animation.durationOf(from, to, initialVelocity) === Infinity) throw new Error("An infinite animation cannot be repeated.");
    return Infinity;
  },
});
