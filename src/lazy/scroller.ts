import type { Stretch } from "./lazy-window.ts";

export type Axis = "vertical" | "horizontal";

/** A test page and a hidden frame have no sizes, so nothing can be left out there. */
export const hasLayout = (): boolean => document.documentElement.clientHeight > 0;

const scrolls = (el: Element, axis: Axis): boolean => {
  const { overflowX, overflowY } = getComputedStyle(el);
  return /auto|scroll/.test(axis === "vertical" ? overflowY : overflowX);
};

/**
 * What scrolls around a list: an element, or the page. Positions are counted along the axis from the start,
 * so right-to-left rows work like all others.
 */
export class Scroller {
  /** null is the page. */
  element: HTMLElement | null = null;
  /** Everything around the list that may scroll. */
  readonly boxes: readonly HTMLElement[];
  /** A dialog, a sheet, or anything fixed that the list is in. The page behind it is not what moves the list. */
  private readonly layer: HTMLElement | null;
  private readonly isMirrored: boolean;

  /** `box` is the element made for this list, when it has one. */
  constructor(list: HTMLElement, private readonly axis: Axis, private readonly box: HTMLElement | null) {
    const boxes: HTMLElement[] = [];
    let layer: HTMLElement | null = null;
    for (let at = list.parentElement; at && at !== document.body; at = at.parentElement) {
      if (scrolls(at, axis)) boxes.push(at);
      if (getComputedStyle(at).position === "fixed") {
        layer = at;
        break;
      }
    }
    this.layer = layer;
    this.boxes = box ? [box] : boxes;
    this.locate();
    this.isMirrored = axis === "horizontal" && getComputedStyle(list).direction === "rtl";
  }

  /**
   * Finds what scrolls. A box that only scrolls sideways looks the same to CSS as one that scrolls both ways, so what
   * counts is whether there is something to scroll.
   */
  locate(): void {
    const isLonger = (el: HTMLElement) =>
      (this.axis === "vertical" ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth) > 1;
    this.element = this.box ?? this.boxes.find(isLonger) ?? (this.layer && (this.boxes[0] ?? this.layer));
  }

  /** Whether a scroll event moved the list. */
  moves(target: EventTarget | null, list: HTMLElement): boolean {
    // The page going up and down changes nothing for a row that scrolls sideways.
    if (this.axis === "horizontal" && this.element) return target === this.element;
    return target === document || (target instanceof Element && target.contains(list));
  }

  stretchOf(el: Element): Stretch {
    const r = el.getBoundingClientRect();
    if (this.axis === "vertical") return { start: r.top, end: r.bottom };
    return this.isMirrored ? { start: -r.right, end: -r.left } : { start: r.left, end: r.right };
  }

  /** The part people can see. A box that is only partly on the screen counts for that part. */
  viewport(): Stretch {
    const { clientHeight, clientWidth } = document.documentElement;
    const size = this.axis === "vertical" ? clientHeight : clientWidth;
    const screen = this.isMirrored ? { start: -size, end: 0 } : { start: 0, end: size };
    if (!this.element) return screen;
    const box = this.stretchOf(this.element);
    const start = Math.max(box.start, screen.start);
    return { start, end: Math.max(start, Math.min(box.end, screen.end)) };
  }

  position(): number {
    const el = this.element ?? document.documentElement;
    if (this.axis === "vertical") return this.element ? el.scrollTop : window.scrollY;
    return Math.abs(this.element ? el.scrollLeft : window.scrollX);
  }
  /** What is left to scroll in each direction. */
  room(): { before: number; after: number } {
    const el = this.element ?? document.documentElement;
    const before = this.position();
    const size = this.axis === "vertical" ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
    return { before, after: Math.max(0, size - before) };
  }

  /** At once, also where the page asks for smooth scrolling. */
  scrollBy(delta: number): void {
    const by = this.isMirrored ? -delta : delta;
    const options: ScrollToOptions = { ...(this.axis === "vertical" ? { top: by } : { left: by }), behavior: "instant" };
    (this.element ?? window).scrollBy(options);
  }
}
