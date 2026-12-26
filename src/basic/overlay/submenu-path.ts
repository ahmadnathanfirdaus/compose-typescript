import type { PointerOffset } from "../../style/modifier/pointer-input.ts";

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
const OPEN_DELAY = 120;
const CLOSE_DELAY = 300;
/** Nobody moves the mouse in a straight line. */
const TOLERANCE = 12;

const side = (p: PointerOffset, a: PointerOffset, b: PointerOffset): number => (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);

/** Whether a point lies between where the mouse left the item and the near edge of the menu that belongs to it. */
export const isOnTheWay = (at: PointerOffset, from: PointerOffset, menu: Box): boolean => {
  const { left, top, right, bottom } = menu;
  const beside = from.x <= left ? left : from.x >= right ? right : undefined;
  const near = from.y <= top ? top : bottom;
  const [a, b] = beside !== undefined
    ? [{ x: beside, y: top - TOLERANCE }, { x: beside, y: bottom + TOLERANCE }]
    : [{ x: left - TOLERANCE, y: near }, { x: right + TOLERANCE, y: near }];
  // A step back from where it left, so the first movements count as well.
  const start = beside !== undefined ? { x: from.x + (beside > from.x ? -TOLERANCE : TOLERANCE), y: from.y } : { x: from.x, y: from.y + (near > from.y ? -TOLERANCE : TOLERANCE) };
  const sides = [side(at, start, a), side(at, a, b), side(at, b, start)];
  return sides.every((s) => s >= 0) || sides.every((s) => s <= 0);
};

/** The one submenu that the mouse is on its way to. */
let heading: SubMenuPointer | null = null;

/**
 * Opens and closes a submenu for the mouse. On the way to it, the mouse crosses the items below: as long as it keeps
 * going there, the submenu stays, and those items do not open theirs.
 */
export class SubMenuPointer {
  /** The last time it was opened from the keyboard. */
  usesKeyboard = false;
  private timer = 0;
  private from: PointerOffset | null = null;
  /** The mouse is on this item, but maybe only on its way to another submenu. */
  private waits = false;
  private next: SubMenuPointer | null = null;

  constructor(private readonly set: (open: boolean) => void, private readonly menu: () => HTMLElement | null | undefined) {}

  /** Call it when the submenu opens or closes for another reason. */
  settle(usesKeyboard: boolean): void {
    clearTimeout(this.timer);
    this.usesKeyboard = usesKeyboard;
  }
  stop(): void {
    clearTimeout(this.timer);
    this.arrive();
  }

  enter(e: PointerEvent): void {
    if (e.pointerType !== "mouse") return;
    this.waits = heading !== null && heading !== this && heading.isComing(e);
    if (heading === this) this.arrive();
    if (!this.waits) return this.later(true, OPEN_DELAY);
    clearTimeout(this.timer);
    heading!.next = this;
  }
  move(e: PointerEvent): void {
    if (e.pointerType !== "mouse" || !this.waits || heading?.isComing(e)) return;
    this.waits = false;
    this.later(true, OPEN_DELAY);
  }
  leave(e: PointerEvent): void {
    if (e.pointerType !== "mouse") return;
    this.waits = false;
    this.later(false, CLOSE_DELAY);
    if (!this.menu()) return;
    heading?.arrive();
    heading = this;
    this.from = { x: e.clientX, y: e.clientY };
    document.addEventListener("pointermove", this.follow);
  }

  private readonly follow = (e: PointerEvent) => {
    if (this.isComing(e)) return this.later(false, CLOSE_DELAY);
    this.later(false, OPEN_DELAY);
    this.arrive();
  };
  private isComing(e: PointerEvent): boolean {
    const menu = this.menu();
    return Boolean(menu && this.from && isOnTheWay({ x: e.clientX, y: e.clientY }, this.from, menu.getBoundingClientRect()));
  }
  /** It is there, or went somewhere else. */
  private arrive(): void {
    document.removeEventListener("pointermove", this.follow);
    this.from = null;
    this.next = null;
    if (heading === this) heading = null;
  }
  private later(open: boolean, delay: number): void {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      const { next } = this;
      if (!open) this.arrive();
      this.usesKeyboard = false;
      this.set(open);
      // The mouse stopped on another item, which has waited until now.
      if (!open && next?.waits) next.set(true);
    }, delay);
  }
}
