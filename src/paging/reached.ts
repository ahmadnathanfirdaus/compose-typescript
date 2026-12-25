import { Modifier, type ModifierChain } from "../style/modifier.ts";

/** Everything above the screen counts as reached too, for people who jump to the end with a key or the scroll bar. */
const ABOVE = "1000000px";

/** Calls `action` once this element is at most `margin` px below the screen. Watches again when `key` changes. */
export const onReached = (key: unknown, margin: number, action: () => void): ModifierChain =>
  Modifier.attach<() => void>({
    name: "onReached", key, value: action,
    setup: (el, read) => {
      if (typeof IntersectionObserver === "undefined") return;
      const box = `${ABOVE} 0px ${margin}px 0px`;
      const observer = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        read()();
        // Newer browsers also apply the margin inside a scrolling part of the page.
      }, { rootMargin: box, scrollMargin: box } as IntersectionObserverInit);
      observer.observe(el);
      return () => observer.disconnect();
    },
  });
