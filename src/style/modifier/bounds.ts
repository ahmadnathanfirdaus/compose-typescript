import { Modifier, type ModifierChain } from "../modifier.ts";

/** In px, borders and padding included. */
export interface LayoutSize {
  width: number;
  height: number;
}

/** Called with the size once it is known, and after every change. Not affected by scale() or graphicsLayer(). */
export const onSizeChanged = (action: (size: LayoutSize) => void): ModifierChain =>
  Modifier.attach({
    name: "onSizeChanged+", value: action,
    setup: (el, read) => {
      let last: LayoutSize | undefined;
      const observer = new ResizeObserver(([entry]) => {
        const box = entry.borderBoxSize?.[0];
        const next = box ? { width: box.inlineSize, height: box.blockSize } : { width: el.offsetWidth, height: el.offsetHeight };
        if (last?.width === next.width && last.height === next.height) return;
        last = next;
        read()(next);
      });
      observer.observe(el, { box: "border-box" });
      return () => observer.disconnect();
    },
  });

export interface LayoutCoordinates {
  size: LayoutSize;
  /** From the top left of the visible window. */
  positionInWindow: { x: number; y: number };
  /** From the top left of the page. Does not change when the page itself scrolls. */
  positionInRoot: { x: number; y: number };
}

/**
 * Where the element is, once and after every scroll or resize, at most once per frame.
 * Browsers do not report every move: one caused only by something else on the page, without a change in size of
 * this element, its parent, or the page, is noticed at the next scroll or resize.
 */
export const onGloballyPositioned = (action: (coordinates: LayoutCoordinates) => void): ModifierChain =>
  Modifier.attach({
    name: "onGloballyPositioned+", value: action,
    setup: (el, read) => {
      let [frame, last] = [0, ""];
      const report = () => {
        frame = 0;
        const { left: x, top: y, width, height } = el.getBoundingClientRect();
        const positionInRoot = { x: x + window.scrollX, y: y + window.scrollY };
        const seen = [x, y, width, height, positionInRoot.x, positionInRoot.y].join();
        if (seen === last) return;
        last = seen;
        read()({ size: { width, height }, positionInWindow: { x, y }, positionInRoot });
      };
      const schedule = () => (frame ||= requestAnimationFrame(report));
      const observer = new ResizeObserver(schedule);
      for (const x of [el, el.parentElement, document.documentElement]) if (x) observer.observe(x);
      window.addEventListener("scroll", schedule, { capture: true, passive: true });
      window.addEventListener("resize", schedule);
      schedule();
      return () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        window.removeEventListener("scroll", schedule, { capture: true });
        window.removeEventListener("resize", schedule);
      };
    },
  });
