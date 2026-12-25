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
 * This file was changed for compose-typescript: translated from Kotlin (FloatDecayAnimationSpec.kt), with time in ms.
 */

/** Movement that slows down by itself, e.g. after a fling. Where it ends follows from its speed. */
export interface DecayAnimationSpec {
  valueAt(elapsed: number, from: number, initialVelocity: number): { value: number; velocity: number };
  durationOf(initialVelocity: number): number;
  targetOf(from: number, initialVelocity: number): number;
}

const FRICTION = -4.2;

export interface ExponentialDecayOptions {
  /** Higher stops sooner and travels less far. */
  frictionMultiplier?: number;
  /** The animation ends below this speed, per second. */
  absVelocityThreshold?: number;
}
export const exponentialDecay = ({ frictionMultiplier = 1, absVelocityThreshold = 0.1 }: ExponentialDecayOptions = {}): DecayAnimationSpec => {
  const threshold = Math.max(0.0000001, Math.abs(absVelocityThreshold));
  const friction = FRICTION * Math.max(0.0001, frictionMultiplier);
  const durationOf = (velocity: number): number =>
    Math.abs(velocity) <= threshold ? 0 : (1000 * Math.log(threshold / Math.abs(velocity))) / friction;
  const valueAt = (elapsed: number, from: number, velocity: number) => {
    const decay = Math.exp((friction * elapsed) / 1000);
    return { value: from - velocity / friction + (velocity / friction) * decay, velocity: velocity * decay };
  };
  return {
    valueAt,
    durationOf,
    targetOf: (from, velocity) => (Math.abs(velocity) <= threshold ? from : valueAt(durationOf(velocity), from, velocity).value),
  };
};
