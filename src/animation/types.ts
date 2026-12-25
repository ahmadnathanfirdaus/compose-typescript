/** How a value moves to its target. Created by spring(), tween(), keyframes(), and the others in this folder. */
export interface AnimationSpec {
  /** Position and speed (per second) after `elapsed` ms, for one number. */
  valueAt(elapsed: number, from: number, to: number, initialVelocity: number): { value: number; velocity: number };
  /** Total time in ms. Infinity when it repeats forever. */
  durationOf(from: number, to: number, initialVelocity: number): number;
  /** The same movement as CSS timing, for animations the browser runs by itself. Sampled from valueAt() when absent. */
  readonly timing?: CssTiming;
  /** Holds fixed values, so it only fits a single number. */
  readonly absolute?: boolean;
}
export interface CssTiming {
  duration: number;
  delay: number;
  /** Any CSS easing function. */
  easing: string;
}
/** Maps progress 0..1 to eased progress. */
export interface Easing {
  (fraction: number): number;
  /** The same curve in CSS, when there is one. */
  readonly css?: string;
}
