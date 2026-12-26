import { canMove, type ElementAnimationSpec } from "./element-spec.ts";
import { ExpandableContent } from "./expandable-content.ts";
import { key } from "../runtime/composer.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import type { WithTag } from "../foundation/element.ts";

type ItemKey = string | number;
interface Shown<T> {
  id: ItemKey;
  item: T;
  /** Added after the list was there. */
  isNew: boolean;
  isLeaving: boolean;
}

/** Keeps items in their place for a while after they left the list. */
class ItemsPresence<T> {
  private shown: Shown<T>[] | null = null;
  private readonly removals = mutableStateOf(0);

  /** Called while composing. */
  merge(items: readonly T[], idOf: (item: T) => ItemKey, canStay: () => boolean): readonly Shown<T>[] {
    void this.removals.value;
    const before = this.shown;
    const known = new Map(before?.map((entry) => [entry.id, entry]));
    const next = items.map((item): Shown<T> => {
      const id = idOf(item);
      return { id, item, isNew: known.get(id)?.isNew ?? before !== null, isLeaving: false };
    });
    const present = new Set(next.map(({ id }) => id));
    // Asked only when something left, never for exported HTML.
    const hasLeaving = before?.some(({ id }) => !present.has(id)) && canStay();
    if (hasLeaving) before!.forEach((entry, i) => {
      if (present.has(entry.id)) return;
      // Behind the one that was before it.
      const neighbor = before![i - 1]?.id;
      next.splice(next.findIndex(({ id }) => id === neighbor) + 1, 0, { ...entry, isLeaving: true });
      present.add(entry.id);
    });
    return (this.shown = next);
  }
  readonly remove = (id: ItemKey): void => {
    this.shown = this.shown!.filter((entry) => entry.id !== id || !entry.isLeaving);
    this.removals.value++;
  };
}

export interface AnimatedItemsProps<T> extends WithTag {
  key: (item: T) => ItemKey;
  /** null switches the animation off. */
  animationSpec?: ElementAnimationSpec | null;
  /** The direction the items grow in. "vertical" by default. */
  axis?: "vertical" | "horizontal";
}

/**
 * Items of a short list, each in an element of its own. A new one grows into its place, and one that is removed shrinks out of it:
 *
 *   Column({ as: "ul", verticalArrangement: Arrangement.spacedBy(8) }, () => {
 *     AnimatedItems(tasks, { key: (t) => t.id, as: "li" }, (task) => TaskRow(task));
 *   });
 *
 * Those that are there from the start do not move. For long lists, take a LazyColumn with animateItem().
 */
export const AnimatedItems = <T>(items: readonly T[], p: AnimatedItemsProps<T>, content: (item: T) => void): void => {
  const { key: idOf, animationSpec, ...rest } = p;
  const presence = remember(() => new ItemsPresence<T>());
  for (const { id, item, isNew, isLeaving } of presence.merge(items, idOf, () => canMove(animationSpec))) {
    key(id, () => AnimatedItem({ id, isNew, isLeaving, animationSpec, onGone: presence.remove, ...rest }, item, content));
  }
};

interface AnimatedItemProps extends Omit<AnimatedItemsProps<never>, "key">, Omit<Shown<unknown>, "item"> {
  onGone: (id: ItemKey) => void;
}
const AnimatedItem = <T>({ id, isNew, isLeaving, onGone, ...rest }: AnimatedItemProps, item: T, content: (item: T) => void): void => {
  ExpandableContent(!isLeaving, () => content(item), { ...rest, initiallyExpanded: !isNew, onGone: () => onGone(id) });
};
