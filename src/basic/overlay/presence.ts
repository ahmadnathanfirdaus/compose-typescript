import { EnterTransition, type ExitTransition } from "../../animation/enter-exit.ts";
import { PresenceAnimator } from "../../animation/presence-animator.ts";
import { tween } from "../../animation/specs.ts";
import type { AnimationSpec } from "../../animation/types.ts";
import type { ElementRef } from "../../host/types.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";

/** How transitions move that do not say so themselves. A function gets the element, e.g. to read the CSS variables of a theme. */
export type OverlaySpec = AnimationSpec | ((element: HTMLElement) => AnimationSpec);
const DEFAULT = tween(200);
const specFor = (element: HTMLElement, spec: OverlaySpec = DEFAULT): AnimationSpec => (typeof spec === "function" ? spec(element) : spec);

/** One moving part of an overlay, such as the panel or the shade behind it. */
export class AnimatedPart {
  readonly ref: ElementRef = { current: null };
  private readonly animator = new PresenceAnimator();

  enter(transition: EnterTransition | undefined, spec?: OverlaySpec): void {
    const element = this.ref.current;
    if (element) this.animator.enter(element, transition ?? EnterTransition.None, specFor(element, spec));
  }
  async exit(transition: ExitTransition | undefined, spec?: OverlaySpec): Promise<void> {
    const element = this.ref.current;
    if (element && transition) await this.animator.exit(element, transition, specFor(element, spec));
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
