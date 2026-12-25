import type { EnterTransition, ExitTransition } from "../../animation/enter-exit.ts";
import { PresenceAnimator } from "../../animation/presence-animator.ts";
import { tween } from "../../animation/specs.ts";
import type { AnimationSpec } from "../../animation/types.ts";
import type { ElementRef } from "../../host/types.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { defaultMotion } from "../../style/theme.ts";

export type Speed = "fast" | "medium" | "slow";

/** The durations of the theme are CSS variables, while the browser's animation engine needs numbers. */
const themeSpec = (element: Element, speed: Speed): AnimationSpec => {
  const style = getComputedStyle(element);
  const read = (name: "standard" | Speed) => style.getPropertyValue(`--k-motion-${name}`).trim() || defaultMotion[name];
  const time = read(speed);
  const duration = parseFloat(time) * (time.endsWith("ms") ? 1 : 1000) || 0;
  return { ...tween(duration), timing: { duration, delay: 0, easing: read("standard") } };
};

/** One moving part of an overlay, such as the panel or the shade behind it. */
export class AnimatedPart {
  readonly ref: ElementRef = { current: null };
  private readonly animator = new PresenceAnimator();

  enter(transition: EnterTransition, speed: Speed): void {
    const element = this.ref.current;
    if (element) this.animator.enter(element, transition, themeSpec(element, speed));
  }
  async exit(transition: ExitTransition, speed: Speed): Promise<void> {
    const element = this.ref.current;
    if (element) await this.animator.exit(element, transition, themeSpec(element, speed));
  }
}

/** Keeps the content of an overlay on the page until its exit animation is over. */
export class Presence {
  private present = false;
  private readonly removals = mutableStateOf(0);
  /** A new object for every exit, to ignore one that was taken back. */
  private leaving: object | null = null;

  /** Call it while composing: whether there is something to show. */
  isPresent(open: boolean): boolean {
    void this.removals.value;
    if (open) this.present = true;
    return this.present;
  }

  stay(): void {
    this.leaving = null;
  }
  /** `onGone` runs just before the content is removed. */
  async leave(animations: Promise<void>[], onGone: () => void): Promise<void> {
    const attempt = (this.leaving = {});
    await Promise.all(animations);
    if (this.leaving !== attempt) return;
    onGone();
    this.remove();
  }
  remove(): void {
    this.present = false;
    this.removals.value++;
  }
}

/**
 * null when there is nothing to show. Ask before calling the composables of an overlay, so one that is closed costs
 * nothing: there is a menu on every post of a feed.
 */
export const rememberPresence = (open: boolean): Presence | null => {
  const presence = remember(() => new Presence());
  return presence.isPresent(open) ? presence : null;
};

/**
 * The latest value while open, and the last one from before closing after that. Dialogs often show data that is
 * cleared in the same step that closes them, and people would see it disappear before the dialog does.
 */
export const rememberWhileOpen = <T>(open: boolean, value: T): T => {
  const kept = remember(() => ({ value }));
  if (open) kept.value = value;
  return kept.value;
};
