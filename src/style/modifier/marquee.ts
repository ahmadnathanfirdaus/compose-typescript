import { Modifier, type ModifierChain } from "../modifier.ts";

export interface MarqueeOptions {
  /** px per second. */
  velocity?: number;
  /** Times to repeat; people need to be able to read without something moving, so it does not go on forever. */
  iterations?: number;
  /** Rest at the start and at the end, in ms. */
  delay?: number;
}

/**
 * Text on one line that slides by when it does not fit. Pauses under the mouse and while focused.
 * With reduced motion, and in exported HTML, it ends in "..." instead. For text, not for rows of other elements.
 */
export const basicMarquee = (options: MarqueeOptions = {}): ModifierChain =>
  Modifier.css({ display: "block", "max-width": "100%", overflow: "hidden", "white-space": "nowrap", "text-overflow": "ellipsis" }).attach<MarqueeOptions>({
    name: "basicMarquee", key: Object.values(options).join(), value: options,
    setup: (el) => {
      const { velocity = 30, iterations = 3, delay = 1200 } = options;
      const still = matchMedia("(prefers-reduced-motion: reduce)");
      let animation: Animation | undefined;
      const controller = new AbortController();
      const { signal } = controller;

      const stop = () => {
        animation?.cancel();
        animation = undefined;
        el.style.removeProperty("text-overflow");
      };
      const start = () => {
        stop();
        const hidden = el.scrollWidth - el.clientWidth;
        if (hidden <= 0 || still.matches || !el.animate) return;
        el.style.setProperty("text-overflow", "clip");
        const slide = (hidden / velocity) * 1000;
        const total = slide + delay * 2;
        animation = el.animate([
          { textIndent: "0" }, { textIndent: "0", offset: delay / total },
          { textIndent: `${-hidden}px`, offset: (delay + slide) / total }, { textIndent: `${-hidden}px` },
        ], { duration: total, iterations });
        animation.onfinish = stop;
      };

      const resize = new ResizeObserver(start);
      resize.observe(el);
      const text = new MutationObserver(start);
      text.observe(el, { childList: true, characterData: true, subtree: true });
      still.addEventListener("change", start, { signal });
      for (const type of ["pointerenter", "focusin"]) el.addEventListener(type, () => animation?.pause(), { signal });
      for (const type of ["pointerleave", "focusout"]) el.addEventListener(type, () => animation?.play(), { signal });
      return () => {
        resize.disconnect();
        text.disconnect();
        controller.abort();
        stop();
      };
    },
  });
