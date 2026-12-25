/*
 * Copyright 2019 The Android Open Source Project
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
 * This file was changed for compose-typescript: translated from Kotlin (Easing.kt), and curves are solved numerically instead of with Compose's path math.
 */
import type { Easing } from "./types.ts";

const bezier = (p1: number, p2: number, t: number): number => {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
};

/** A cubic Bézier curve through (0, 0) and (1, 1), with control points (a, b) and (c, d). Same as cubic-bezier() in CSS. */
export const CubicBezierEasing = (a: number, b: number, c: number, d: number): Easing => {
  if (![a, b, c, d].every(Number.isFinite) || a < 0 || a > 1 || c < 0 || c > 1) {
    throw new Error(`CubicBezierEasing(${a}, ${b}, ${c}, ${d}) is not valid: a and c have to be between 0 and 1.`);
  }
  const curve = (fraction: number): number => {
    if (fraction <= 0 || fraction >= 1) return fraction;
    // x only grows with t when a and c are within 0..1, so halving the range always finds it.
    let [low, high] = [0, 1];
    for (let i = 0; i < 30; i++) {
      const middle = (low + high) / 2;
      if (bezier(a, c, middle) < fraction) low = middle;
      else high = middle;
    }
    return bezier(b, d, (low + high) / 2);
  };
  return Object.assign(curve, { css: `cubic-bezier(${a}, ${b}, ${c}, ${d})` });
};

export const LinearEasing: Easing = Object.assign((fraction: number) => fraction, { css: "linear" });
/** For elements that begin and end at rest. */
export const FastOutSlowInEasing = /* @__PURE__ */ CubicBezierEasing(0.4, 0, 0.2, 1);
/** For elements that come in: starts at full speed and ends at rest. */
export const LinearOutSlowInEasing = /* @__PURE__ */ CubicBezierEasing(0, 0, 0.2, 1);
/** For elements that go out: starts at rest and ends at full speed. */
export const FastOutLinearInEasing = /* @__PURE__ */ CubicBezierEasing(0.4, 0, 1, 1);
