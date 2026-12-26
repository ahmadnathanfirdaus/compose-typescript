import type { ElementRef } from "../host/types.ts";
import { key } from "../runtime/composer.ts";
import { CompositionLocalProvider } from "../runtime/composition-local.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import type { AlignValue } from "../style/arrangement.ts";
import { Modifier, type ModifierChain } from "../style/modifier.ts";
import { Element, type WithModifier } from "../foundation/element.ts";
import { contentSizeModifier } from "./content-size.ts";
import { LocalContentVisible } from "./content-visible.ts";
import { fadeIn, fadeOut, scaleIn, type ContentTransform, type ExitTransition } from "./enter-exit.ts";
import { PresenceAnimator } from "./presence-animator.ts";
import { spring, Spring, tween } from "./specs.ts";
import type { TransitionSegment } from "./transition.ts";
import type { AnimationSpec } from "./types.ts";

interface Entry<S> {
  id: number;
  key: unknown;
  state: S;
  ref: ElementRef;
  animator: PresenceAnimator;
  /** Last width on screen in px, so leaving content keeps its line breaks. */
  width: string | null;
  /** A new object each time it starts to leave, to ignore an exit that was taken back. */
  leaving: object | null;
}

/** What is on screen: the content of the target state, and older content that is still leaving. */
class ContentEntries<S> {
  list: Entry<S>[] = [];
  target!: Entry<S>;
  transform: ContentTransform = { enter: fadeIn(), exit: fadeOut() };
  private started = false;
  private nextId = 0;
  /** Changes when old content is gone. */
  private readonly removals = mutableStateOf(0);

  constructor(private readonly label?: string) {}

  /** Runs while composing, so it must give the same result when nothing changed. */
  show(state: S, contentKey: unknown, transformOf: (segment: TransitionSegment<S>) => ContentTransform): void {
    void this.removals.value;
    const previous: Entry<S> | undefined = this.target;
    if (previous && Object.is(previous.key, contentKey)) {
      if (Object.is(previous.state, state)) return;
      previous.state = state;
      // A new list tells the content that something in it changed, because entries are plain objects.
      this.list = [...this.list];
      return;
    }
    let entry = this.list.find((e) => Object.is(e.key, contentKey));
    if (entry) entry.state = state;
    else {
      entry = { id: this.nextId++, key: contentKey, state, ref: { current: null }, animator: new PresenceAnimator(this.label), width: null, leaving: null };
      this.list = [...this.list, entry];
    }
    this.target = entry;
    if (previous) this.transform = transformOf({ initialState: previous.state, targetState: state });
  }

  /** Runs once the content of the new target is on the page. */
  start(): void {
    const { target, transform } = this;
    const first = !this.started;
    this.started = true;
    target.leaving = null;
    if (first) return;
    const fallback = spring({ stiffness: Spring.StiffnessMediumLow });
    if (target.ref.current) target.animator.enter(target.ref.current, transform.enter, fallback);
    for (const entry of this.list) if (entry !== target && !entry.leaving) void this.leave(entry, transform.exit, fallback);
  }

  private async leave(entry: Entry<S>, exit: ExitTransition, fallback: AnimationSpec): Promise<void> {
    const attempt = (entry.leaving = {});
    const element = entry.ref.current;
    if (element && entry.width) element.style.setProperty("width", entry.width);
    if (element) await entry.animator.exit(element, exit, fallback);
    if (entry.leaving !== attempt) return;
    this.list = this.list.filter((e) => e !== entry);
    this.removals.value++;
  }
}

const rememberWidth = <S>(entry: Entry<S>): ModifierChain => Modifier.attach({
  name: "remember-width", key: entry, value: entry,
  setup: (element) => {
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => { entry.width = getComputedStyle(element).width; });
    observer.observe(element);
    return () => observer.disconnect();
  },
});

export interface AnimatedContentProps<S> extends WithModifier {
  /** e.g. ({ initialState, targetState }) => slideInVertically((h) => h).togetherWith(slideOutVertically((h) => -h)) */
  transitionSpec?: (segment: TransitionSegment<S>) => ContentTransform;
  /** States with the same key share their content, which then updates in place. The state itself by default. */
  contentKey?: (state: S) => unknown;
  /** Where content sits while the container is larger. Without it, content starts at the top and fills the width. */
  contentAlignment?: AlignValue;
  /** Shown in the Animations panel of the browser's developer tools. */
  label?: string;
}

const defaultTransform = (): ContentTransform => {
  const animationSpec = tween(220, { delayMillis: 90 });
  return fadeIn({ animationSpec }).plus(scaleIn({ initialScale: 0.92, animationSpec }))
    .togetherWith(fadeOut({ animationSpec: tween(90) }));
};

/**
 * Animates between the contents of different states. `content` gets the state it belongs to: use that one rather than the
 * current state, because the old content is still composed while it leaves.
 *
 *   AnimatedContent(step, (step) => { if (step === 1) Address(); else Payment(); });
 */
export const AnimatedContent = <S>(targetState: S, content: (state: S) => void, p: AnimatedContentProps<S> = {}): void => {
  const entries = remember(() => new ContentEntries<S>(p.label));
  entries.show(targetState, p.contentKey ? p.contentKey(targetState) : targetState, p.transitionSpec ?? defaultTransform);
  // Taken out of the mutable objects, because a lambda only counts as changed when a variable it captures did.
  const { list, target, transform } = entries;
  const { sizeTransform = {} } = transform;

  Element("div", {
    modifier: Modifier.css({
      display: "grid", "grid-template-areas": '"stack"', position: "relative",
      "align-items": p.contentAlignment?.block ?? "start", "justify-items": p.contentAlignment?.inline ?? "stretch",
    }).then(p.modifier).then(contentSizeModifier(sizeTransform)),
  }, () => {
    for (const entry of list) {
      const { state } = entry;
      key(entry.id, () => {
        const leaving = entry !== target;
        const placed = Modifier.css({ "grid-area": "stack", "min-width": "0", position: leaving ? "absolute" : "relative" }).then(rememberWidth(entry));
        Element("div", {
          ref: entry.ref,
          // Out of the flow, so the container takes the size of the new content.
          modifier: leaving ? placed.style({ width: "100%" }) : placed,
          attrs: { inert: leaving },
        }, () => CompositionLocalProvider([LocalContentVisible.provides(!leaving)], () => content(state)));
      });
    }
  });
  DisposableEffect(target.id, () => entries.start());
};

export interface CrossfadeProps extends WithModifier {
  animationSpec?: AnimationSpec;
  label?: string;
}
/** Fades from the old content to the new one. */
export const Crossfade = <S>(targetState: S, content: (state: S) => void, p: CrossfadeProps = {}): void => {
  const { animationSpec = tween() } = p;
  AnimatedContent(targetState, content, {
    modifier: p.modifier,
    label: p.label,
    transitionSpec: () => fadeIn({ animationSpec }).togetherWith(fadeOut({ animationSpec }), null),
  });
};
