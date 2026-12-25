/*
 * Copyright 2020 The Android Open Source Project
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
 * This file was changed for compose-typescript: translated from Kotlin (SpringEstimation.kt), keeping only the variant without mass.
 */

/** Time in ms until the spring stays within `delta` of its target. */
export const springDuration = (
  stiffness: number, dampingRatio: number, initialVelocity: number, initialDisplacement: number, delta: number,
): number => {
  if (initialDisplacement === 0 && initialVelocity === 0) return 0;
  if (dampingRatio === 0) return Infinity;

  // Mirrored so that the start is always on the positive side.
  const p0 = Math.abs(initialDisplacement);
  const v0 = initialDisplacement < 0 ? -initialVelocity : initialVelocity;

  // Roots of x^2 + bx + stiffness = 0, which may be complex.
  const b = 2 * dampingRatio * Math.sqrt(stiffness);
  const partialRoot = b * b - 4 * stiffness;
  const real = partialRoot < 0 ? 0 : Math.sqrt(partialRoot);
  const firstRoot = (-b + real) / 2;
  const seconds = dampingRatio > 1 ? overDamped(firstRoot, (-b - real) / 2, p0, v0, delta)
    : dampingRatio < 1 ? underDamped(firstRoot, Math.sqrt(Math.abs(partialRoot)) / 2, p0, v0, delta)
    : criticallyDamped(firstRoot, p0, v0, delta);
  return Math.max(0, Math.trunc(seconds * 1000));
};

/** Solves the envelope c * e^(r*t) of the oscillation. */
const underDamped = (r: number, imaginary: number, p0: number, v0: number, delta: number): number => {
  const c2 = (v0 - r * p0) / imaginary;
  return Math.log(delta / Math.sqrt(p0 * p0 + c2 * c2)) / r;
};

const laterOf = (t1: number, t2: number): number =>
  !Number.isFinite(t1) ? t2 : !Number.isFinite(t2) ? t1 : Math.max(t1, t2);

const newton = (start: number, fn: (t: number) => number, derivative: (t: number) => number): number => {
  let current = start;
  for (let i = 0; i < 100; i++) {
    const last = current;
    current = last - fn(last) / derivative(last);
    if (!(Math.abs(last - current) > 0.001)) break;
  }
  return current;
};

/** Solves x(t) = c1*e^(r*t) + c2*t*e^(r*t). */
const criticallyDamped = (r: number, c1: number, v0: number, delta: number): number => {
  const c2 = v0 - r * c1;
  const t1 = Math.log(Math.abs(delta / c1)) / r;
  // Lambert's W function, to solve t*e^t.
  const guess = Math.log(Math.abs(delta / c2));
  let t = guess;
  for (let i = 0; i <= 5; i++) t = guess - Math.log(Math.abs(t / r));
  let start = laterOf(t1, t / r);

  const tInflection = -(r * c1 + c2) / (r * c2);
  const xInflection = c1 * Math.exp(r * tInflection) + c2 * tInflection * Math.exp(r * tInflection);
  let signedDelta = -delta;
  if (tInflection > 0) {
    if (-xInflection < delta) {
      if (c2 < 0 && c1 > 0) start = 0;
    } else {
      // Three crossings: between the change of concavity and the inflection, Newton's method finds the last one.
      start = -(2 / r) - c1 / c2;
      signedDelta = delta;
    }
  }
  return newton(start, (x) => (c1 + c2 * x) * Math.exp(r * x) + signedDelta, (x) => (c2 * (r * x + 1) + c1 * r) * Math.exp(r * x));
};

/** Solves x(t) = c1*e^(r1*t) + c2*e^(r2*t). */
const overDamped = (r1: number, r2: number, p0: number, v0: number, delta: number): number => {
  const c2 = (r1 * p0 - v0) / (r1 - r2);
  const c1 = p0 - c2;
  let start = laterOf(Math.log(Math.abs(delta / c1)) / r1, Math.log(Math.abs(delta / c2)) / r2);

  const tInflection = Math.log((c1 * r1) / (-c2 * r2)) / (r2 - r1);
  let signedDelta = -delta;
  if (tInflection > 0) {
    const xInflection = c1 * Math.exp(r1 * tInflection) + c2 * Math.exp(r2 * tInflection);
    if (-xInflection < delta) {
      if (c2 > 0 && c1 < 0) start = 0;
    } else {
      start = Math.log(-(c2 * r2 * r2) / (c1 * r1 * r1)) / (r1 - r2);
      signedDelta = delta;
    }
  }
  const derivative = (t: number) => c1 * r1 * Math.exp(r1 * t) + c2 * r2 * Math.exp(r2 * t);
  if (Math.abs(derivative(start)) < 0.0001) return start;
  return newton(start, (t) => c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t) + signedDelta, derivative);
};
