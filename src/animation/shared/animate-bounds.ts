import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { cssTimingOf } from "../css-timing.ts";
import { spring, Spring } from "../specs.ts";
import type { AnimationSpec } from "../types.ts";
import { applyShift, isSameBounds, shiftBetween, type Bounds } from "./geometry.ts";
import { ShiftAnimator } from "./shift-animator.ts";

export interface AnimateBoundsOptions {
  animationSpec?: AnimationSpec;
  /**
   * "scale" stretches the element from its old size to the new one, which suits pictures and colored shapes. "none" only
   * animates the place, which keeps text sharp. For content that grows, animateContentSize() is the better choice.
   */
  resize?: "scale" | "none";
}

interface Tracked {
  read: () => AnimateBoundsOptions;
  animator: ShiftAnimator;
  last: Bounds;
}

const defaultSpec = spring({ stiffness: Spring.StiffnessMediumLow });

/** Where the layout puts an element inside its parent. Unlike getBoundingClientRect(), animations and scrolling do not count. */
const placeIn = (parent: HTMLElement, element: HTMLElement): Bounds => {
  const isOrigin = element.offsetParent === parent;
  return {
    x: element.offsetLeft - (isOrigin ? 0 : parent.offsetLeft), y: element.offsetTop - (isOrigin ? 0 : parent.offsetTop),
    width: element.offsetWidth, height: element.offsetHeight,
  };
};

/** Follows all animated children of one parent, so a long list needs one observer instead of one per row. */
class ParentBounds {
  private readonly children = new Map<HTMLElement, Tracked>();
  private parentWidth: number;
  private readonly mutations = new MutationObserver(() => this.check(true));
  private readonly sizes: ResizeObserver | null;

  constructor(private readonly parent: HTMLElement) {
    this.parentWidth = parent.clientWidth;
    this.mutations.observe(parent, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class", "style"] });
    // Runs after layout and before paint, so a picture that has just loaded does not make its neighbours jump first.
    this.sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => this.check(false));
    this.sizes?.observe(parent);
  }

  get isEmpty(): boolean { return this.children.size === 0; }

  add(element: HTMLElement, read: () => AnimateBoundsOptions): void {
    this.children.set(element, { read, animator: new ShiftAnimator(element), last: placeIn(this.parent, element) });
    this.sizes?.observe(element);
  }
  remove(element: HTMLElement): void {
    this.children.get(element)?.animator.cancel();
    this.children.delete(element);
    this.sizes?.unobserve(element);
    if (!this.isEmpty) return;
    this.mutations.disconnect();
    this.sizes?.disconnect();
  }

  private check(changed: boolean): void {
    const width = this.parent.clientWidth;
    // A resized window or panel is followed directly.
    const isResized = !changed && width !== this.parentWidth;
    this.parentWidth = width;
    const moves: (() => void)[] = [];
    for (const [element, tracked] of this.children) {
      if (element.parentElement !== this.parent) continue;
      const now = placeIn(this.parent, element);
      const { last, animator, read } = tracked;
      if (isSameBounds(last, now)) continue;
      tracked.last = now;
      // Nothing to come from: it was not displayed, or is not any more.
      if (isResized || !last.width || !now.width) continue;
      const { animationSpec = defaultSpec, resize = "scale" } = read();
      const shift = shiftBetween(applyShift(last, animator.current), now);
      moves.push(() => animator.play(resize === "none" ? { ...shift, scaleX: 1, scaleY: 1 } : shift, cssTimingOf(animationSpec)));
    }
    // Everything is measured before anything is written.
    for (const move of moves) move();
  }
}

const parents = new WeakMap<HTMLElement, ParentBounds>();

/**
 * Moves an element smoothly to its new place when the layout around it changes: another order, a new neighbour, or a row
 * that becomes a column. A change midway continues from what is on screen.
 *
 *   for (const p of people) key(p.id, () => Avatar(p, Modifier.then(animateBounds())));
 */
export const animateBounds = (options: AnimateBoundsOptions = {}): ModifierChain =>
  Modifier.attach<AnimateBoundsOptions>({
    name: "animate-bounds", value: options,
    setup: (element, read) => {
      const parent = element.parentElement;
      if (!parent || typeof MutationObserver === "undefined") return;
      let group = parents.get(parent);
      if (!group || group.isEmpty) parents.set(parent, (group = new ParentBounds(parent)));
      group.add(element, read);
      return () => group.remove(element);
    },
  });
