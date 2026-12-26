import { positionPopup, type PhysicalSide, type PopupPlacement } from "./popup-position.ts";

export interface FollowOptions extends Required<PopupPlacement> {
  matchAnchorWidth?: boolean;
}

/** A place in the window, as in the clientX and clientY of an event. */
export interface Point {
  x: number;
  y: number;
}

let names = 0;
const ANCHOR = "anchor-name";
/** With anchor positioning the browser moves the popup while scrolling, in the same frame as the page. */
const hasAnchorPositioning = (): boolean =>
  Boolean(globalThis.CSS?.supports?.("position-anchor", "--k") && CSS.supports("top", "anchor(--k bottom, 1px)"));

const nameAnchor = (anchor: HTMLElement): { name: string; remove: () => void } => {
  const before = anchor.style.getPropertyValue(ANCHOR) || getComputedStyle(anchor).getPropertyValue(ANCHOR);
  const name = `--k-anchor-${++names}`;
  const others = before && before !== "none" ? `${before}, ` : "";
  anchor.style.setProperty(ANCHOR, others + name);
  return {
    name,
    remove: () => {
      const left = anchor.style.getPropertyValue(ANCHOR).split(",").map((n) => n.trim()).filter((n) => n && n !== name);
      if (left.length) anchor.style.setProperty(ANCHOR, left.join(", "));
      else anchor.style.removeProperty(ANCHOR);
    },
  };
};

const placeOf = (left: number, top: number) => ({ left, top, right: left, bottom: top, width: 0, height: 0 });

/** What is at a point moves along when the page scrolls, and so does the popup that belongs to it. */
export const elementAt = ({ x, y }: Point): HTMLElement | null => {
  const element = document.elementFromPoint?.(x, y);
  // Things inside an <svg> cannot be an anchor in every browser.
  return element?.closest<HTMLElement>("svg")?.parentElement ?? (element as HTMLElement | null);
};

/**
 * Keeps a popup next to its anchor while the page scrolls and sizes change. The side and the shift are computed here;
 * following the anchor is left to CSS where the browser can do that. With a point, the popup belongs to that place on the
 * anchor instead of to its edges.
 */
export const followAnchor = (
  popup: HTMLElement, anchor: HTMLElement, read: () => FollowOptions, onMoved?: (side: PhysicalSide) => void, point?: Point,
): (() => void) => {
  const named = hasAnchorPositioning() ? nameAnchor(anchor) : null;
  if (named) popup.style.setProperty("position-anchor", named.name);
  const start = anchor.getBoundingClientRect();
  /** From the corner of the anchor to the point. */
  const inside = point && { x: point.x - start.left, y: point.y - start.top };
  let frame = 0;

  const place = () => {
    frame = 0;
    if (!anchor.isConnected) return;
    const options = read();
    const { style } = popup;
    const box = anchor.getBoundingClientRect();
    const a = inside ? placeOf(box.left + inside.x, box.top + inside.y) : box;
    const viewport = window.visualViewport;
    const root = document.documentElement;
    const view = viewport
      ? { left: viewport.offsetLeft, top: viewport.offsetTop, width: Math.min(viewport.width, root.clientWidth), height: viewport.height }
      : { left: 0, top: 0, width: root.clientWidth, height: root.clientHeight };
    if (options.matchAnchorWidth) style.width = `${a.width}px`;
    // While it is limited, the height it would like to have is that of its content.
    const wanted = style.maxHeight ? popup.scrollHeight + popup.offsetHeight - popup.clientHeight : popup.offsetHeight;
    const at = positionPopup({
      ...options, anchor: a, rtl: getComputedStyle(anchor).direction === "rtl",
      popup: { width: popup.offsetWidth, height: wanted }, view,
    });

    /** An edge of the anchor. The number is what counts without anchor positioning. */
    const edge = (side: PhysicalSide, px: number, fromFarSide = false) => {
      const measured = fromFarSide ? `calc(100% - ${px}px)` : `${px}px`;
      return named ? `anchor(${named.name} ${side}, ${measured})` : measured;
    };
    const vertical = at.side === "top" || at.side === "bottom";
    const inset = { top: "auto", right: "auto", bottom: "auto", left: "auto" };
    const { gap } = options;
    // A point is measured from the top left corner, whichever side the popup is on.
    const { x, y } = inside ?? { x: 0, y: 0 };
    if (at.side === "bottom") inset.top = `calc(${inside ? edge("top", box.top) : edge("bottom", a.bottom)} + ${y + gap}px)`;
    if (at.side === "top") inset.bottom = `calc(${edge("top", box.top, true)} + ${gap - y}px)`;
    if (at.side === "right") inset.left = `calc(${inside ? edge("left", box.left) : edge("right", a.right)} + ${x + gap}px)`;
    if (at.side === "left") inset.right = `calc(${edge("left", box.left, true)} + ${gap - x}px)`;
    if (vertical) inset.left = `calc(${edge("left", box.left)} + ${x + at.shift}px)`;
    else inset.top = `calc(${edge("top", box.top)} + ${y + at.shift}px)`;
    Object.assign(style, inset);
    style.maxHeight = wanted > at.maxHeight ? `${at.maxHeight}px` : "";
    // For an arrow: which side of the anchor this is on, and how far the middle of the anchor is from its top or left edge.
    popup.setAttribute("data-k-side", at.side);
    style.setProperty("--k-anchor-at", `${(vertical ? a.width : a.height) / 2 - at.shift}px`);
    onMoved?.(at.side);
  };
  const schedule = () => (frame ||= requestAnimationFrame(place));

  const controller = new AbortController();
  const { signal } = controller;
  const observer = new ResizeObserver(schedule);
  observer.observe(popup);
  observer.observe(anchor);
  // Its content can grow without the popup growing, once the popup has reached its largest size.
  for (const child of popup.children) observer.observe(child);
  window.addEventListener("scroll", (e) => popup.contains(e.target as Node) || schedule(), { signal, capture: true, passive: true });
  window.addEventListener("resize", schedule, { signal });
  window.visualViewport?.addEventListener("resize", schedule, { signal });
  window.visualViewport?.addEventListener("scroll", schedule, { signal });
  place();
  return () => {
    cancelAnimationFrame(frame);
    controller.abort();
    observer.disconnect();
    named?.remove();
  };
};
