import { positionPopup, type PhysicalSide, type PopupPlacement } from "./popup-position.ts";

export interface FollowOptions extends Required<PopupPlacement> {
  matchAnchorWidth?: boolean;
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

/**
 * Keeps a popup next to its anchor while the page scrolls and sizes change. The side and the shift are computed here;
 * following the anchor is left to CSS where the browser can do that.
 */
export const followAnchor = (popup: HTMLElement, anchor: HTMLElement, read: () => FollowOptions, onMoved?: (side: PhysicalSide) => void): (() => void) => {
  const named = hasAnchorPositioning() ? nameAnchor(anchor) : null;
  if (named) popup.style.setProperty("position-anchor", named.name);
  let frame = 0;

  const place = () => {
    frame = 0;
    const options = read();
    const { style } = popup;
    const a = anchor.getBoundingClientRect();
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
    if (at.side === "bottom") inset.top = `calc(${edge("bottom", a.bottom)} + ${options.gap}px)`;
    if (at.side === "top") inset.bottom = `calc(${edge("top", a.top, true)} + ${options.gap}px)`;
    if (at.side === "right") inset.left = `calc(${edge("right", a.right)} + ${options.gap}px)`;
    if (at.side === "left") inset.right = `calc(${edge("left", a.left, true)} + ${options.gap}px)`;
    if (vertical) inset.left = `calc(${edge("left", a.left)} + ${at.shift}px)`;
    else inset.top = `calc(${edge("top", a.top)} + ${at.shift}px)`;
    Object.assign(style, inset);
    style.maxHeight = wanted > at.maxHeight ? `${at.maxHeight}px` : "";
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
