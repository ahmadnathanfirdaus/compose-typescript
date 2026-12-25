import { mutableStateOf, type MutableState, type State } from "../runtime/state.ts";
import { colorConverter, FloatConverter, type TwoWayConverter } from "./converters.ts";
import { exponentialDecay, type DecayAnimationSpec } from "./decay.ts";
import { onEachFrame } from "./frame-clock.ts";
import { prefersReducedMotion } from "./reduced-motion.ts";
import { spring } from "./specs.ts";
import type { AnimationSpec } from "./types.ts";

/**
 * Why an animation ended: it reached its target, ran into a bound, was replaced by another call (or stop()),
 * or its AbortSignal was aborted.
 */
export type AnimationEndReason = "Finished" | "BoundReached" | "Interrupted" | "Cancelled";

export interface AnimationResult<T> {
  endReason: AnimationEndReason;
  value: T;
  /** Speed per second at the moment it ended, e.g. to bounce off a bound. */
  velocity: T;
}

export interface AnimateToOptions<T> {
  animationSpec?: AnimationSpec;
  /** Speed per second. The current speed by default, so an interrupted movement stays smooth. */
  initialVelocity?: T;
  signal?: AbortSignal;
}

interface Motion {
  duration: number;
  at(elapsed: number): { vector: number[]; velocity: number[] };
  end: number[];
}
interface Running {
  startTime: number | null;
  lastTime: number | null;
  finish(reason: AnimationEndReason): void;
}

const pad = (vector: number[], length: number): number[] =>
  vector.length >= length ? vector : [...vector, ...new Array<number>(length - vector.length).fill(0)];

/** A new object with the same numbers is the same value, so `{ x, y }` can be written inline. */
export const isSameValue = <T>(converter: TwoWayConverter<T>, a: T, b: T): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object") return false;
  const other = converter.convertToVector(b);
  return converter.convertToVector(a).every((n, i) => n === other[i]);
};

/**
 * A value that can be animated from event handlers and effects. One animation runs at a time: a new one takes over from
 * the current value and speed.
 *
 *   const offset = remember(() => new Animatable(0));
 *   Box({ modifier: Modifier.graphicsLayer(() => ({ translationX: offset.value })), ... });
 *   const result = await offset.animateTo(120, { animationSpec: spring(), signal });
 *
 * `value` is state. Reading it while composing reruns that composable on every frame, so read values that move inside
 * the lambda of Modifier.graphicsLayer() or animatedStyle(), which only write to the element.
 *
 * With reduced motion on, the value changes at once and the promise still resolves after the usual time, so a sequence
 * keeps its pace.
 */
export class Animatable<T = number> {
  private readonly converter: TwoWayConverter<T>;
  private readonly current: MutableState<T>;
  private readonly target: MutableState<T>;
  private readonly active = mutableStateOf(false);
  private vector: number[];
  private velocityVector: number[];
  private lower: number[] | null = null;
  private upper: number[] | null = null;
  private running: Running | null = null;

  /** Numbers and CSS colors need no converter. */
  constructor(initialValue: T, converter?: TwoWayConverter<T>) {
    this.converter = converter ?? defaultConverter(initialValue);
    this.vector = this.converter.convertToVector(initialValue);
    this.velocityVector = this.vector.map(() => 0);
    this.current = mutableStateOf(initialValue);
    this.target = mutableStateOf(initialValue);
  }

  get value(): T { return this.current.value; }
  /** Where the running animation goes, or the current value. */
  get targetValue(): T { return this.target.value; }
  get isRunning(): boolean { return this.active.value; }
  /** Per second. Not state: read it where it is needed, e.g. when a drag ends. */
  get velocity(): T { return this.converter.convertFromVector(this.velocityVector); }
  asState(): State<T> { return this.current; }

  animateTo(targetValue: T, { animationSpec = spring(), initialVelocity, signal }: AnimateToOptions<T> = {}): Promise<AnimationResult<T>> {
    if (animationSpec.absolute && typeof targetValue !== "number") {
      throw new Error("keyframes() with value only works for a single number. Use fraction for colors and other values.");
    }
    if (signal?.aborted) return Promise.resolve(this.result("Cancelled", this.velocityVector));
    this.startFromRest();
    const goal = this.converter.convertToVector(targetValue);
    const size = Math.max(goal.length, this.vector.length);
    const [from, to] = [pad(this.vector, size), pad(goal, size)];
    const speed = pad(initialVelocity === undefined ? this.velocityVector : this.converter.convertToVector(initialVelocity), size);
    return this.run({
      // Every number has its own duration; the longest one decides.
      duration: Math.max(0, ...from.map((n, i) => animationSpec.durationOf(n, to[i], speed[i]))),
      end: to,
      at: (elapsed) => split(from.map((n, i) => animationSpec.valueAt(elapsed, n, to[i], speed[i]))),
    }, speed, targetValue, signal);
  }

  /** Keeps moving at `initialVelocity` and slows down by itself. Pair it with updateBounds() to stop at an edge. */
  animateDecay(
    initialVelocity: T, { animationSpec = exponentialDecay(), signal }: { animationSpec?: DecayAnimationSpec; signal?: AbortSignal } = {},
  ): Promise<AnimationResult<T>> {
    if (signal?.aborted) return Promise.resolve(this.result("Cancelled", this.velocityVector));
    this.startFromRest();
    const from = this.vector;
    const speed = pad(this.converter.convertToVector(initialVelocity), from.length);
    const end = from.map((n, i) => animationSpec.targetOf(n, speed[i]));
    return this.run({
      duration: Math.max(0, ...speed.map((v) => animationSpec.durationOf(v))),
      end,
      at: (elapsed) => split(from.map((n, i) => animationSpec.valueAt(elapsed, n, speed[i]))),
    }, speed, this.converter.convertFromVector(end), signal);
  }

  /** Changes the value at once and ends the running animation. */
  snapTo(targetValue: T): void {
    this.end("Interrupted");
    this.converter.reset?.();
    const vector = this.converter.convertToVector(targetValue);
    const clamped = this.clamp(vector);
    const value = clamped === vector ? targetValue : this.converter.convertFromVector(clamped);
    this.write(clamped, value);
    this.velocityVector = clamped.map(() => 0);
    this.target.value = value;
  }

  /** Ends the running animation and stays at the current value. */
  stop(): void {
    this.end("Interrupted");
  }

  /** Animations end when they reach a bound. Leave one out to remove it. */
  updateBounds(lowerBound?: T, upperBound?: T): void {
    const lower = lowerBound === undefined ? null : this.converter.convertToVector(lowerBound);
    const upper = upperBound === undefined ? null : this.converter.convertToVector(upperBound);
    if (lower && upper && lower.some((n, i) => n > upper[i])) throw new Error("The lower bound of an animation cannot be above its upper bound.");
    this.lower = lower;
    this.upper = upper;
    if (this.running) return;
    const clamped = this.clamp(this.vector);
    if (clamped === this.vector) return;
    this.write(clamped, this.converter.convertFromVector(clamped));
    this.target.value = this.value;
  }

  private run(motion: Motion, speed: number[], targetValue: T, signal?: AbortSignal): Promise<AnimationResult<T>> {
    // Taking over in the middle of a movement continues its time, so no frame is lost.
    const continueFrom = this.running?.lastTime ?? null;
    this.end("Interrupted");
    this.velocityVector = speed;
    this.target.value = targetValue;
    this.active.value = true;

    if (prefersReducedMotion()) {
      const still = speed.map(() => 0);
      const settled = motion.duration === Infinity ? this.vector : motion.end;
      motion = { ...motion, at: () => ({ vector: settled, velocity: still }) };
    }

    return new Promise((resolve) => {
      const running: Running = {
        startTime: continueFrom,
        lastTime: continueFrom,
        finish: (reason) => {
          stopFrames();
          signal?.removeEventListener("abort", abort);
          this.running = null;
          const result = this.result(reason, this.velocityVector);
          this.velocityVector = this.velocityVector.map(() => 0);
          this.active.value = false;
          resolve(result);
        },
      };
      const abort = () => running.finish("Cancelled");
      const stopFrames = onEachFrame((time) => {
        running.startTime ??= time;
        running.lastTime = time;
        const elapsed = time - running.startTime;
        const done = elapsed >= motion.duration;
        const { vector, velocity } = motion.at(Math.min(elapsed, motion.duration));
        this.velocityVector = velocity;
        const next = done ? motion.end : vector;
        const clamped = this.clamp(next);
        this.write(clamped, done && clamped === next ? targetValue : this.converter.convertFromVector(clamped));
        if (clamped !== next) {
          this.target.value = this.converter.convertFromVector(clamped);
          running.finish("BoundReached");
        } else if (done) {
          running.finish("Finished");
        }
      });
      this.running = running;
      signal?.addEventListener("abort", abort);
    });
  }

  private startFromRest(): void {
    if (this.running || !this.converter.reset) return;
    this.converter.reset();
    this.vector = this.converter.convertToVector(this.value);
    this.velocityVector = this.vector.map(() => 0);
  }

  private end(reason: AnimationEndReason): void {
    this.running?.finish(reason);
  }

  private write(vector: number[], value: T): void {
    this.vector = vector;
    this.current.value = value;
  }

  private result(endReason: AnimationEndReason, velocity: number[]): AnimationResult<T> {
    return { endReason, value: this.value, velocity: this.converter.convertFromVector(velocity) };
  }

  /** Returns the same array when nothing is out of bounds. */
  private clamp(vector: number[]): number[] {
    const { lower, upper } = this;
    if (!lower && !upper) return vector;
    const clamped = vector.map((n, i) => Math.min(upper?.[i] ?? Infinity, Math.max(lower?.[i] ?? -Infinity, n)));
    return clamped.some((n, i) => n !== vector[i]) ? clamped : vector;
  }
}

const split = (parts: { value: number; velocity: number }[]) => ({
  vector: parts.map((p) => p.value), velocity: parts.map((p) => p.velocity),
});

const defaultConverter = <T>(value: T): TwoWayConverter<T> => {
  if (typeof value === "number") return FloatConverter as unknown as TwoWayConverter<T>;
  if (typeof value === "string") return colorConverter() as unknown as TwoWayConverter<T>;
  throw new Error("Animatable needs a converter for values other than numbers and colors.");
};
