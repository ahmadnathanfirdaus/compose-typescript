import type { Attachment } from "../../host/types.ts";
import type { PointerOffset } from "../../style/modifier/pointer-input.ts";
import { onEachFrame } from "../../animation/frame-clock.ts";
import { scrollersAround } from "../../foundation/gesture/drag/auto-scroll.ts";
import { detectItemDrag } from "../../foundation/gesture/drag/item-drag.ts";
import { edgeSpeed } from "../../foundation/gesture/drag/scroll-speed.ts";

export interface ColumnDrag {
  /** Whether `id` may go next to `target`, e.g. because both stay in view while the others scroll. Everywhere by default. */
  canDrop?: (id: string, target: string) => boolean;
  /** The person let go. Move the column `id` to the place before or after `target`. */
  onMove: (id: string, target: string, side: "before" | "after") => void;
}

const HEAD = "[data-k-column]";
/** What has a use of its own in a head. */
const OWN_USE = "[role=separator],[aria-haspopup]";

const startDrag = (row: HTMLElement, read: () => ColumnDrag): (() => void) => {
  const controller = new AbortController();
  const heads = () => [...row.querySelectorAll<HTMLElement>(`:scope>${HEAD}`)];
  const idOf = (head: HTMLElement) => head.dataset.kColumn!;
  let held: HTMLElement | null = null;
  let target: { head: HTMLElement; side: "before" | "after" } | null = null;
  let grabbed = 0;
  let shift = 0;
  let at: PointerOffset = { x: 0, y: 0 };

  const mark = (next: typeof target) => {
    target?.head.removeAttribute("data-k-drop");
    target = next;
    target?.head.setAttribute("data-k-drop", target.side);
    if (!held) return;
    held.setAttribute("data-k-moving", target ? "somewhere" : "");
    if (!target) return;
    const { left, right } = target.head.getBoundingClientRect();
    const isAtLeft = (target.side === "before") !== (getComputedStyle(row).direction === "rtl");
    held.style.setProperty("--k-drop-at", `${(isAtLeft ? left : right) - held.getBoundingClientRect().left}px`);
  };
  const look = () => {
    if (!held) return;
    // Where it would be without being dragged, also after the table scrolled.
    const home = held.getBoundingClientRect().left - shift;
    shift = at.x - grabbed - home;
    held.style.setProperty("translate", `${shift}px 0`);

    const isMirrored = getComputedStyle(row).direction === "rtl";
    const { canDrop } = read();
    const places = heads().filter((head) => head !== held && (canDrop?.(idOf(held!), idOf(head)) ?? true)).map((head) => {
      const { left, right } = head.getBoundingClientRect();
      return { head, distance: Math.max(left - at.x, at.x - right, 0), isLeft: at.x < (left + right) / 2 };
    });
    const nearest = places.length ? places.reduce((a, b) => (b.distance < a.distance ? b : a)) : null;
    const side = nearest && nearest.isLeft !== isMirrored ? "before" : "after";
    // Next to where it is already.
    const beside = side === "before" ? held.nextElementSibling : held.previousElementSibling;
    mark(!nearest || nearest.head === beside || (isOver(held, at.x + shift) && nearest.distance > 0) ? null : { head: nearest.head, side });
  };
  /** Sideways only: the page itself has no reason to move. */
  const scroll = () => {
    let last = 0;
    const box = scrollersAround(row)[0];
    return onEachFrame((time) => {
      const seconds = last ? Math.min(50, time - last) / 1000 : 0;
      last = time;
      const { left, right } = box === document.scrollingElement ? { left: 0, right: innerWidth } : box.getBoundingClientRect();
      const by = edgeSpeed(at.x, left, right) * seconds;
      if (!by) return;
      box.scrollBy({ left: by, behavior: "instant" });
      look();
    });
  };
  let stopScroll = () => {};
  const finish = (isDropped: boolean) => {
    stopScroll();
    const [head, place] = [held, target];
    held?.style.removeProperty("translate");
    held?.style.removeProperty("--k-drop-at");
    held?.removeAttribute("data-k-moving");
    held = null;
    shift = 0;
    mark(null);
    if (isDropped && head && place) read().onMove(idOf(head), idOf(place.head), place.side);
  };

  detectItemDrag(row, controller.signal, {
    onStart: (start, event) => {
      held = (event.target as Element).closest<HTMLElement>(HEAD);
      if (!held) return;
      at = start;
      grabbed = start.x - held.getBoundingClientRect().left;
      held.setAttribute("data-k-moving", "");
      stopScroll = scroll();
    },
    onMove: (next) => {
      at = next;
      look();
    },
    onEnd: () => finish(true),
    onCancel: () => finish(false),
  }, { isEnabled: ({ target: pressed }) => (pressed as Element).closest(HEAD)?.parentElement === row && !(pressed as Element).closest(OWN_USE) });
  return () => {
    controller.abort();
    finish(false);
  };
};
const isOver = (head: HTMLElement, x: number): boolean => {
  const { left, right } = head.getBoundingClientRect();
  return x >= left && x <= right;
};

/**
 * For the row with the heads of a table: heads with the attribute data-k-column can be dragged to another place. A finger
 * holds still for a moment first, so swiping still scrolls. While it lasts, the head has data-k-moving, and the one it
 * would go next to has data-k-drop="before" or "after". With "somewhere" in data-k-moving, --k-drop-at is the way from
 * the left of the head to that place, for a line that lies above both. People without a pointer need another way, such as a menu.
 *
 *   BasicTable({ headerModifier: Modifier.attach(columnDrag({ onMove })), ... });
 */
export const columnDrag = (value: ColumnDrag): Attachment<ColumnDrag> => ({ name: "columnDrag", value, setup: startDrag });
