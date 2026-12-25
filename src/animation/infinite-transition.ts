import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import type { State } from "../runtime/state.ts";
import { Animatable } from "./animatable.ts";
import { withLabel } from "./animate-as-state.ts";
import { colorConverter, FloatConverter, type TwoWayConverter } from "./converters.ts";
import { infiniteRepeatable, tween } from "./specs.ts";
import type { AnimationSpec } from "./types.ts";

export interface InfiniteAnimationProps {
  /** infiniteRepeatable() around any other animation. */
  animationSpec?: AnimationSpec;
  label?: string;
}

/** Values that keep moving for as long as they are shown. Made by rememberInfiniteTransition(). */
export class InfiniteTransition {
  constructor(readonly label?: string) {}

  animateValue<T>(initialValue: T, targetValue: T, converter: TwoWayConverter<T>, p: InfiniteAnimationProps = {}): State<T> {
    return withLabel(p.label, () => {
      const animatable = remember(converter, () => new Animatable(initialValue, converter));
      // As text, because inline objects are new on every run.
      DisposableEffect(JSON.stringify([initialValue, targetValue]), () => {
        animatable.snapTo(initialValue);
        void animatable.animateTo(targetValue, { animationSpec: p.animationSpec ?? infiniteRepeatable(tween()) });
        return () => animatable.stop();
      });
      return animatable.asState();
    });
  }
  animateFloat(initialValue: number, targetValue: number, p?: InfiniteAnimationProps): State<number> {
    return this.animateValue(initialValue, targetValue, FloatConverter, p);
  }
  /** Any CSS color, like animateColorAsState(). */
  animateColor(initialValue: string, targetValue: string, p: InfiniteAnimationProps = {}): State<string> {
    return withLabel(p.label, () => this.animateValue(initialValue, targetValue, remember(colorConverter), { animationSpec: p.animationSpec }));
  }
}

/**
 * The exported HTML, and visitors who asked for reduced motion, see the initial values standing still. Read the values
 * inside Modifier.graphicsLayer() or animatedStyle(), because they change on every frame for as long as they are shown.
 * A loop that never depends on state is cheaper as CSS: see widgetCss().
 */
export const rememberInfiniteTransition = (label?: string): InfiniteTransition => remember(() => new InfiniteTransition(label));
