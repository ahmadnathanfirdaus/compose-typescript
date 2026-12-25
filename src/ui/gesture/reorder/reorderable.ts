import { key } from "../../../runtime/composer.ts";
import { DisposableEffect } from "../../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../../runtime/remember.ts";
import { derivedStateOf } from "../../../runtime/state.ts";
import { widgetCss } from "../../../style/css-registry.ts";
import { Modifier, px, type ModifierChain, type Size } from "../../../style/modifier.ts";
import { Colors, Shapes } from "../../../style/theme.ts";
import { Element, type WithModifier } from "../../element.ts";
import { Grid, type GridProps } from "../../layout/grid.ts";
import { detectItemDrag, HOLD_CSS } from "../drag/item-drag.ts";
import { prepareLiveRegion } from "../drag/live-region.ts";
import { ReorderController, type ItemKey, type ReorderLabels, type ReorderLayout } from "./reorder-controller.ts";
import type { ListId, ReorderGroup } from "./reorder-group.ts";

const useReorderCss = widgetCss("reorder", [
  // Drawn as a copy next to the pointer meanwhile.
  `[data-k-held=pointer]{opacity:0}`,
  `[data-k-held=keyboard]{position:relative;z-index:1;outline:2px solid var(--k-primary);outline-offset:2px;box-shadow:0 8px 20px rgb(0 0 0/.2)}`,
  `[data-k-held=away]{position:absolute;opacity:0;pointer-events:none}`,
]);

export interface ReorderableItemScope {
  readonly index: number;
  /** It is being moved right now. */
  readonly isDragging: boolean;
  /**
   * Makes an element the handle of this item, together with `dragFrom: "handle"`. The label is its name, e.g.
   * "Move Beach". A finger can drag a handle at once, without holding it first. Pressing it picks the item up as well,
   * and pressing another item puts it there, for people who cannot drag.
   *
   *   Box({ modifier: scope.dragHandle(stringResource("move", photo.name)) }, () => Icon(GRIP));
   */
  dragHandle(label: string): ModifierChain;
  /** Moves it without dragging, for a menu or buttons of the app. */
  moveTo(index: number): void;
}

export interface ReorderableProps<T> extends WithModifier {
  /** Name of the list for screen readers. */
  label: string;
  items: readonly T[];
  itemKey: (item: T) => ItemKey;
  /** Called once, when the item is let go. Change the list right away: `items.value = moveItem(items.value, from, to)`. */
  onMove: (from: number, to: number) => void;
  /** Words for people who use a screen reader or the keyboard. */
  labels?: ReorderLabels<T>;
  /**
   * "item" (the default) is the whole item. "handle" suits items with buttons or text to select; see dragHandle(). Only
   * a handle works without dragging, so with "item" offer buttons that call `scope.moveTo()` too.
   */
  dragFrom?: "item" | "handle";
  gap?: Size;
  enabled?: boolean;
  /** Lets items move to other lists with the same group. */
  group?: ReorderGroup<T>;
  /** Tells the lists of a group apart. */
  listId?: ListId;
  onDragStarted?: (item: T) => void;
  onDragStopped?: (item: T) => void;
}
export type ReorderableContent<T> = (item: T, scope: ReorderableItemScope) => void;
export interface ReorderableGridProps<T> extends ReorderableProps<T>, Pick<GridProps, "columns" | "minColumnWidth"> {}

/**
 * A list people can put in another order: with a mouse or pen, with a finger after holding an item for a moment, and
 * from the keyboard with Space, the arrow keys, Home, and End. The others make room while something is held. Every
 * item has to be on the page, so it does not work inside a lazy list.
 *
 *   ReorderableColumn({ label, items: songs.value, itemKey: (s) => s.id, onMove: (from, to) => vm.move(from, to) },
 *     (song, { isDragging }) => SongRow(song, isDragging));
 */
export const ReorderableColumn = <T>(p: ReorderableProps<T>, item: ReorderableContent<T>): void => ReorderableList(p, "column", item);

/** Items next to each other. Add `modifier: Modifier.horizontalScroll()` when they do not fit. */
export const ReorderableRow = <T>(p: ReorderableProps<T>, item: ReorderableContent<T>): void => ReorderableList(p, "row", item);

/** Items in columns, also when some are higher than others. */
export const ReorderableGrid = <T>(p: ReorderableGridProps<T>, item: ReorderableContent<T>): void => ReorderableList(p, "grid", item);

const ReorderableList = <T>(p: ReorderableGridProps<T>, layout: ReorderLayout, content: ReorderableContent<T>): void => {
  useReorderCss();
  const source = rememberUpdatedState({ ...p, layout });
  const controller = remember(() => new ReorderController<T>(source, () => source.value.group));
  const { items, itemKey, group, listId } = p;

  const Items = () => {
    items.forEach((item, index) => {
      const id = itemKey(item);
      key(id, () => ReorderableItem(p, controller, item, index, content));
    });
    const guest = controller.guest.value;
    if (guest) key("k-guest", () => Element("li", {
      ref: controller.guestRef,
      modifier: Modifier.css({ "box-sizing": "border-box", "flex-shrink": "0", "max-width": "100%" }).border(2, Colors.primary, "dashed").borderRadius(Shapes.small).background(Colors.primaryContainer)
        .style({ height: px(guest.height), ...(layout === "row" && { width: px(guest.width) }) }),
      attrs: { "aria-hidden": "true" },
    }));
  };
  // Items measure their place from here.
  const frame = Modifier.position("relative").attr("role", "list").semantics(p.label).ref(controller.container);
  if (layout === "grid") Grid({ as: "ul", columns: p.columns, minColumnWidth: p.minColumnWidth, gap: p.gap, modifier: frame.then(p.modifier) }, Items);
  else {
    Element("ul", {
      modifier: Modifier.css({ display: "flex", "flex-direction": layout, ...(p.gap !== undefined && { gap: px(p.gap) }) }).fillMaxWidth().then(frame).then(p.modifier),
    }, Items);
  }

  DisposableEffect(group, listId, () => group?.add(controller, listId ?? p.label));
  DisposableEffect(items.map(itemKey).join("\n"), () => controller.itemsChanged());
  DisposableEffect(controller, () => {
    prepareLiveRegion(controller.container.current!);
    return () => controller.cancel();
  });
};

interface Picking<T> {
  controller: ReorderController<T>;
  itemKey: ItemKey;
}

/** The element people press to move an item: the item itself or its handle. */
const pickUpFrom = <T>(isHandle: boolean, controller: ReorderController<T>, itemKey: ItemKey): ModifierChain =>
  Modifier.focusable().css({ cursor: "grab", ...HOLD_CSS, ...(isHandle && { "touch-action": "none" }) }).attach<Picking<T>>({
    name: "reorder-grip", key: itemKey, value: { controller, itemKey },
    setup: (element, read) => {
      const abort = new AbortController();
      detectItemDrag(element, abort.signal, {
        onStart: (at) => read().controller.pickUp(read().itemKey, at),
        onMove: (at) => read().controller.move(at),
        onEnd: () => read().controller.drop(),
        onCancel: () => read().controller.cancel(),
      }, { isHandle });
      if (isHandle) element.addEventListener("click", () => read().controller.onPress(read().itemKey), { signal: abort.signal });
      element.addEventListener("keydown", (e) => read().controller.onKey(read().itemKey, element, e), { signal: abort.signal, capture: true });
      return () => abort.abort();
    },
  });

const ReorderableItem = <T>(p: ReorderableProps<T>, controller: ReorderController<T>, item: T, index: number, content: ReorderableContent<T>): void => {
  const id = p.itemKey(item);
  const { enabled = true, dragFrom = "item" } = p;
  const instructions = p.labels?.instructions;
  // Only the item that is picked up or let go reruns, not the whole list.
  const isDragging = remember(controller, id, () => derivedStateOf(() => controller.heldKey.value === id));
  const scope: ReorderableItemScope = {
    index,
    get isDragging() { return isDragging.value; },
    dragHandle: (label) => {
      const look = Modifier.sizeIn({ minWidth: 44, minHeight: 44 }).css({ display: "inline-grid", "place-items": "center" }).borderRadius(Shapes.small)
        .attrs({ role: "button", "aria-label": label, "aria-description": instructions, "data-k-handle": "", "aria-disabled": enabled ? undefined : "true" });
      return enabled ? look.then(pickUpFrom(true, controller, id)) : look.alpha(0.5);
    },
    moveTo: (to) => controller.moveTo(id, to),
  };
  const place = Modifier.css({ "min-width": "0", "flex-shrink": "0" }).attach({
    name: "reorder-item", key: id, value: controller, setup: (element, read) => read().addItem(id, element),
  });
  Element("li", {
    modifier: enabled && dragFrom === "item" ? place.then(pickUpFrom(false, controller, id)).attrs({ "aria-description": instructions }) : place,
  }, () => content(item, scope));
};
