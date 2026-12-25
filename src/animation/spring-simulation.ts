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
 * This file was changed for compose-typescript: translated from Kotlin (SpringSimulation.kt) to one function, with 64-bit numbers and time in seconds.
 */

/** Position and speed of a spring after `seconds`, starting `displacement` away from its target. */
export const springMotion = (
  stiffness: number, dampingRatio: number, displacement: number, velocity: number, seconds: number,
): { displacement: number; velocity: number } => {
  const naturalFreq = Math.sqrt(stiffness);
  const r = -dampingRatio * naturalFreq;

  if (dampingRatio > 1) {
    const s = naturalFreq * Math.sqrt(dampingRatio * dampingRatio - 1);
    const gammaPlus = r + s;
    const gammaMinus = r - s;
    const b = (gammaMinus * displacement - velocity) / (gammaMinus - gammaPlus);
    const a = displacement - b;
    const minus = a * Math.exp(gammaMinus * seconds);
    const plus = b * Math.exp(gammaPlus * seconds);
    return { displacement: minus + plus, velocity: minus * gammaMinus + plus * gammaPlus };
  }
  if (dampingRatio === 1) {
    const b = velocity + naturalFreq * displacement;
    const decay = Math.exp(-naturalFreq * seconds);
    const position = (displacement + b * seconds) * decay;
    return { displacement: position, velocity: -naturalFreq * position + b * decay };
  }
  const dampedFreq = naturalFreq * Math.sqrt(1 - dampingRatio * dampingRatio);
  const sinCoeff = (-r * displacement + velocity) / dampedFreq;
  const decay = Math.exp(r * seconds);
  const cos = Math.cos(dampedFreq * seconds);
  const sin = Math.sin(dampedFreq * seconds);
  const position = decay * (displacement * cos + sinCoeff * sin);
  return {
    displacement: position,
    velocity: position * r + decay * dampedFreq * (sinCoeff * cos - displacement * sin),
  };
};
