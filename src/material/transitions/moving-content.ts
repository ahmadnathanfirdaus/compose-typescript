import { AnimatedVisibility, Modifier, remember, rememberUpdatedState, type AnimationSpec, type Content, type EnterTransition, type ExitTransition, type WithModifier } from "../../framework.ts";
import type { MotionOptions, Way } from "./theme-motion.ts";

export interface TransitionProps extends WithModifier, MotionOptions {}

type SpecOf = (element: HTMLElement) => AnimationSpec;
/** The theme and the size are only known when it starts to move, and AnimatedVisibility wants its numbers before. So this one is read late. */
const readLate = (read: () => AnimationSpec): AnimationSpec => ({
  valueAt: (...args) => read().valueAt(...args), durationOf: (...args) => read().durationOf(...args), get timing() { return read().timing; },
});

export interface Movement {
  /** Both get the element, which is at its place. */
  enter: (element: () => HTMLElement, spec: AnimationSpec) => EnterTransition;
  exit: (element: () => HTMLElement, spec: AnimationSpec) => ExitTransition;
  specOf: (way: Way) => SpecOf;
}
/** Internal: what the five transitions have in common. */
export const MovingContent = (open: boolean, content: Content, { modifier = Modifier }: WithModifier, movement: Movement): void => {
  const latest = rememberUpdatedState(movement);
  const held = remember(() => {
    const own: { element: HTMLElement | null } = { element: null };
    const element = () => own.element!;
    const spec = (way: Way) => readLate(() => latest.value.specOf(way)(element()));
    return { own, element, enter: spec("enter"), exit: spec("exit") };
  });
  const { own, element, enter, exit } = held;
  const hold = remember(() => (el: HTMLElement) => { own.element = el; });
  AnimatedVisibility(open, content, {
    enter: movement.enter(element, enter), exit: movement.exit(element, exit), animationSpec: enter,
    modifier: Modifier.attach({ name: "movingContent", key: held, value: null, setup: hold }).then(modifier),
  });
};
