import { cssTimingOf, supportedEasing } from "../animation/css-timing.ts";
import { prefersReducedMotion } from "../animation/reduced-motion.ts";
import { spring, Spring, tween } from "../animation/specs.ts";
import type { AnimationSpec } from "../animation/types.ts";
import { Modifier, type ModifierChain } from "../style/modifier.ts";
import type { LazyItems } from "./lazy-items.ts";
import type { LazySlot } from "./lazy-slots.ts";
import type { ListAnimator } from "./list-animator.ts";
import type { LazyItemKey } from "./types.ts";

export interface AnimateItemOptions {
  /** null switches one part off. */
  fadeInSpec?: AnimationSpec | null;
  placementSpec?: AnimationSpec | null;
  fadeOutSpec?: AnimationSpec | null;
}
const DEFAULTS: Required<AnimateItemOptions> = {
  fadeInSpec: tween(250), placementSpec: spring({ stiffness: Spring.StiffnessMediumLow }), fadeOutSpec: tween(180),
};

const animated = new WeakMap<Element, () => AnimateItemOptions>();

/**
 * For the outermost element of an item in a lazy list: it fades in when it is added, moves when its place in the list
 * changes, and fades out when it is removed. Scrolling never starts an animation. The items need a key.
 *
 *   items(tasks, { key: (t) => t.id }, (task) => TaskRow(task, { modifier: animateItem() }));
 */
export const animateItem = (options: AnimateItemOptions = {}): ModifierChain =>
  Modifier.attr("data-k-animate-item", "").attach<AnimateItemOptions>({
    name: "animateItem", value: options,
    setup: (el, read) => {
      animated.set(el, read);
    },
  });

interface Before {
  target: HTMLElement;
  item: HTMLElement;
  rect: DOMRect;
  options: Required<AnimateItemOptions>;
}

const targetIn = (item: HTMLElement | null): HTMLElement | null => {
  const found = item?.querySelector<HTMLElement>("[data-k-animate-item]");
  // Not one of a list inside this item.
  return found && found.closest("[data-k-lazy-item]") === item ? found : null;
};
const optionsOf = (el: Element): Required<AnimateItemOptions> => ({ ...DEFAULTS, ...animated.get(el)?.() });

const run = (el: HTMLElement, frames: Keyframe[], spec: AnimationSpec): Animation => {
  const { duration, delay, easing } = cssTimingOf(spec);
  return el.animate(frames, { duration, delay, easing: supportedEasing(easing), fill: "backwards" });
};

/** Compares the rows before and after the list changed, and lets the browser animate the difference. */
export class ItemAnimator implements ListAnimator {
  private before: Map<LazyItemKey, Before> | null = null;
  private known: LazyItems | null = null;
  private readonly moves = new WeakMap<HTMLElement, Animation>();

  /** Called while composing, when the old rows are still on the page. */
  capture(slots: readonly LazySlot[], items: LazyItems): void {
    // A second change before the first is on the page still starts from what people see.
    if (this.before) return;
    const before = new Map<LazyItemKey, Before>();
    for (const slot of slots) {
      const item = slot.element.current;
      const target = targetIn(item);
      if (item && target?.isConnected) before.set(slot.key, { item, target, rect: target.getBoundingClientRect(), options: optionsOf(target) });
    }
    this.before = before;
    this.known = items;
  }

  /** Called once everything is in its new place. */
  play(slots: readonly LazySlot[], items: LazyItems, list: HTMLElement): void {
    const { before, known } = this;
    this.before = this.known = null;
    if (!before || !known || typeof list.animate !== "function") return;
    const reduced = prefersReducedMotion();
    for (const slot of slots) {
      const target = targetIn(slot.element.current);
      if (!target) continue;
      const old = before.get(slot.key);
      const { fadeInSpec, placementSpec } = optionsOf(target);
      if (!old) {
        if (fadeInSpec && known.placeOf(slot.key) === undefined) run(target, [{ opacity: "0" }, { opacity: "1" }], fadeInSpec);
        continue;
      }
      if (!placementSpec || reduced) continue;
      this.moves.get(target)?.cancel();
      const now = target.getBoundingClientRect();
      const [x, y] = [old.rect.left - now.left, old.rect.top - now.top];
      if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
      this.moves.set(target, run(target, [{ translate: `${x}px ${y}px` }, { translate: "0px 0px" }], placementSpec));
    }
    for (const [key, old] of before) {
      if (items.placeOf(key) === undefined && old.options.fadeOutSpec && !old.item.isConnected) leave(old, list);
    }
  }
}

/** The row is no longer part of the list; its elements are shown a little longer on top of it. */
const leave = ({ item, rect, options }: Before, list: HTMLElement): void => {
  const at = list.getBoundingClientRect();
  item.setAttribute("aria-hidden", "true");
  item.inert = true;
  Object.assign(item.style, {
    position: "absolute", margin: "0", top: `${rect.top - at.top - list.clientTop}px`, left: `${rect.left - at.left - list.clientLeft}px`,
    width: `${rect.width}px`, pointerEvents: "none",
  });
  list.append(item);
  const animation = run(item, [{ opacity: "1" }, { opacity: "0" }], options.fadeOutSpec!);
  animation.onfinish = animation.oncancel = () => item.remove();
};
