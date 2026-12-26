import { LocalContentVisible } from "./content-visible.ts";
import { canMove, specFor, type ElementAnimationSpec } from "./element-spec.ts";
import { expandHorizontally, expandVertically, fadeIn, fadeOut, shrinkHorizontally, shrinkVertically, type EnterTransition, type ExitTransition } from "./enter-exit.ts";
import { PresenceAnimator } from "./presence-animator.ts";
import type { Content } from "../runtime/composer.ts";
import { CompositionLocalProvider } from "../runtime/composition-local.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { Modifier, type ModifierChain } from "../style/modifier.ts";
import { Element, type WithTag } from "../foundation/element.ts";

/** Things that open and close in place. The start of the content stays where it is, and its end is cut off while there is no room for it. */
export const EXPAND = expandVertically({ expandFrom: "Top" });
export const SHRINK = shrinkVertically({ shrinkTowards: "Top" });

const MOVES: Record<"vertical" | "horizontal", readonly [EnterTransition, ExitTransition]> = {
  vertical: [EXPAND.plus(fadeIn()), SHRINK.plus(fadeOut())],
  horizontal: [expandHorizontally({ expandFrom: "Start" }).plus(fadeIn()), shrinkHorizontally({ shrinkTowards: "Start" }).plus(fadeOut())],
};

export interface ExpansionOptions {
  /** null switches the animation off. */
  animationSpec?: ElementAnimationSpec | null;
  /** The direction it grows in. "vertical" by default. */
  axis?: "vertical" | "horizontal";
  /** false makes something that is expanded from the start grow into its place, such as a new item of a list. */
  initiallyExpanded?: boolean;
  /** It has shrunk, and is no longer on the page. */
  onGone?: () => void;
}
export interface Expansion {
  /** Whether the element belongs on the page: while it is expanded, and until it has shrunk. */
  isPresent: boolean;
  /** For the element that grows and shrinks. Margins inside of it have to stay there, as in a Column or with `display: flow-root`. */
  modifier: ModifierChain;
}

/** Follows one element that comes and goes. The element is another one every time. */
class ExpansionMotion {
  private readonly animator = new PresenceAnimator("expansion");
  private readonly removals = mutableStateOf(0);
  private element: HTMLElement | null = null;
  /** Expanded before its element was on the page. */
  private isWaiting = false;
  /** A new object every time, to ignore a removal that was taken back. */
  private leaving: object | null = null;

  constructor(private wasExpanded: boolean, private readonly read: () => ExpansionOptions) {}

  /** Called while composing. */
  isPresent(expanded: boolean, options: ExpansionOptions): boolean {
    void this.removals.value;
    return expanded || this.leaving !== null || (this.wasExpanded && canMove(options.animationSpec));
  }
  readonly attach = (element: HTMLElement): (() => void) => {
    this.element = element;
    if (this.isWaiting) this.enter(element);
    return () => { this.element = null; };
  };
  private transitions(): readonly [EnterTransition, ExitTransition] { return MOVES[this.read().axis ?? "vertical"]; }

  private enter(element: HTMLElement): void {
    this.isWaiting = false;
    const { animationSpec } = this.read();
    if (canMove(animationSpec)) this.animator.enter(element, this.transitions()[0], specFor(element, animationSpec));
    else this.animator.stop();
  }
  /** Called when `expanded` is on the page. */
  follow(expanded: boolean): void {
    if (this.wasExpanded === expanded) return;
    this.wasExpanded = expanded;
    this.leaving = null;
    const { element } = this;
    this.isWaiting = expanded && !element;
    if (expanded) {
      if (element) this.enter(element);
      return;
    }
    const { animationSpec } = this.read();
    if (!element || !canMove(animationSpec)) return this.read().onGone?.();
    const leaving = (this.leaving = {});
    void this.animator.exit(element, this.transitions()[1], specFor(element, animationSpec)).then(() => {
      if (this.leaving !== leaving) return;
      this.leaving = null;
      this.removals.value++;
      this.read().onGone?.();
    });
  }
}

/** What ExpandableContent does, for an element that has to be inside of another one that also comes and goes, such as a table row. */
export const rememberExpansion = (expanded: boolean, options: ExpansionOptions = {}): Expansion => {
  const latest = rememberUpdatedState(options);
  const motion = remember(() => new ExpansionMotion(options.initiallyExpanded ?? expanded, () => latest.value));
  DisposableEffect(expanded, () => motion.follow(expanded));
  return { isPresent: motion.isPresent(expanded, options), modifier: Modifier.attr("inert", !expanded).attach({ name: "expansion", key: motion, value: null, setup: motion.attach }) };
};

export interface ExpandableContentProps extends WithTag, ExpansionOptions {}

/** Or the element would change its size once it is no longer cut off. */
const keepsMargins = Modifier.css({ display: "flow-root" });

/**
 * Content that grows into its place and shrinks out of it, so what is around it moves along:
 *
 *   ExpandableContent(error !== null, () => Text(error!));
 *
 * - Nothing moves when the page opens, and for people who asked for less motion.
 * - Pressed again halfway, it goes back from where it is.
 * - While it shrinks it shows what it showed before, cannot be focused, and is silent for screen readers. Then it leaves the page.
 * - The gap of a Column around it comes and goes along with it.
 *
 * For something that people open themselves, take BasicDisclosure, which also works without JavaScript. For other effects, take
 * AnimatedVisibility.
 */
export const ExpandableContent = (expanded: boolean, content: Content, p: ExpandableContentProps = {}): void => {
  const { as = "div", modifier, ...options } = p;
  const expansion = rememberExpansion(expanded, options);
  // Often the same change that closes it also takes away what it shows.
  const last = remember(() => ({ content }));
  if (expanded) last.content = content;
  const shown = last.content;
  if (!expansion.isPresent) return;
  Element(as, { modifier: keepsMargins.then(expansion.modifier).then(modifier) }, () => CompositionLocalProvider([LocalContentVisible.provides(expanded)], shown));
};
