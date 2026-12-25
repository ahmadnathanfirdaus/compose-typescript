import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf, type MutableState, type State } from "../runtime/state.ts";
import { rememberAnimatedValue, withLabel, type AnimationTracker } from "./animate-as-state.ts";
import { colorConverter, FloatConverter, IntConverter, type TwoWayConverter } from "./converters.ts";
import { spring } from "./specs.ts";
import type { AnimationSpec } from "./types.ts";

/** The change a transition is making. */
export interface TransitionSegment<S> {
  initialState: S;
  targetState: S;
}
export interface TransitionAnimationProps<S> {
  /** Picks the movement per change, e.g. slower when opening than when closing. */
  transitionSpec?: (segment: TransitionSegment<S>) => AnimationSpec;
  /** Tells this value apart from the others, see AnimateAsStateProps.label. */
  label?: string;
}

/** Several values that move together when one state changes. Made by updateTransition(). */
export class Transition<S> {
  private readonly current: MutableState<S>;
  private readonly target: MutableState<S>;
  private readonly active = mutableStateOf(false);
  private readonly moving = new Set<object>();
  private readonly tracker: AnimationTracker = {
    started: (token) => { this.moving.add(token); },
    ended: (token) => { if (this.moving.delete(token)) this.settle(); },
  };
  private change: TransitionSegment<S>;

  constructor(initialState: S, readonly label?: string) {
    this.current = mutableStateOf(initialState);
    this.target = mutableStateOf(initialState);
    this.change = { initialState, targetState: initialState };
  }

  /** The state before the change, until every value has arrived. */
  get currentState(): S { return this.current.value; }
  get targetState(): S { return this.target.value; }
  get isRunning(): boolean { return this.active.value; }
  get segment(): TransitionSegment<S> { return this.change; }

  /** Used by updateTransition(). */
  updateTarget(targetState: S): void {
    const { targetState: previous } = this.change;
    if (Object.is(previous, targetState)) return;
    this.change = { initialState: previous, targetState };
    this.current.value = previous;
    this.target.value = targetState;
  }
  /** Used by updateTransition(), before the effects of the values below it. */
  begin(): void {
    if (Object.is(this.change.initialState, this.change.targetState)) return;
    this.active.value = true;
    // By then the values that need to move have started. Without any, the change is already complete.
    queueMicrotask(() => this.settle());
  }
  private settle(): void {
    if (this.moving.size) return;
    this.current.value = this.change.targetState;
    this.active.value = false;
  }

  animateValue<T>(converter: TwoWayConverter<T>, targetValueByState: (state: S) => T, p: TransitionAnimationProps<S> = {}): State<T> {
    return withLabel(p.label, () => rememberAnimatedValue(
      targetValueByState(this.targetState), converter, () => p.transitionSpec?.(this.change) ?? spring(), undefined, this.tracker,
    ));
  }
  animateFloat(targetValueByState: (state: S) => number, p?: TransitionAnimationProps<S>): State<number> {
    return this.animateValue(FloatConverter, targetValueByState, p);
  }
  /** A number of pixels. */
  animateDp(targetValueByState: (state: S) => number, p: TransitionAnimationProps<S> = {}): State<number> {
    return this.animateValue(FloatConverter, targetValueByState, {
      ...p, transitionSpec: p.transitionSpec ?? (() => spring({ visibilityThreshold: 0.1 })),
    });
  }
  animateInt(targetValueByState: (state: S) => number, p?: TransitionAnimationProps<S>): State<number> {
    return this.animateValue(IntConverter, targetValueByState, p);
  }
  /** Any CSS color, like animateColorAsState(). */
  animateColor(targetValueByState: (state: S) => string, p: TransitionAnimationProps<S> = {}): State<string> {
    return withLabel(p.label, () => this.animateValue(remember(colorConverter), targetValueByState, { transitionSpec: p.transitionSpec }));
  }
}

/**
 *   const transition = updateTransition(expanded);
 *   const angle = transition.animateFloat((open) => (open ? 180 : 0), { label: "angle" });
 *   const tint = transition.animateColor((open) => (open ? Colors.primary : Colors.muted), { label: "tint" });
 */
export const updateTransition = <S>(targetState: S, { label }: { label?: string } = {}): Transition<S> =>
  withLabel(label, () => {
    const transition = remember(() => new Transition(targetState, label));
    transition.updateTarget(targetState);
    DisposableEffect(targetState, () => transition.begin());
    return transition;
  });
