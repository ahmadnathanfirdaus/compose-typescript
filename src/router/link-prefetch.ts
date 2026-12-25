import type { Attachment } from "../host/types.ts";
import type { Router } from "./router.ts";

interface Connection {
  saveData?: boolean;
  effectiveType?: string;
}
const connection = (): Connection | undefined => (navigator as { connection?: Connection }).connection;

/** The person asked for less data, or there is no connection at all. */
export const savesData = (): boolean =>
  Boolean(connection()?.saveData) || navigator.onLine === false || matchMedia("(prefers-reduced-data: reduce)").matches;

/** Only Chrome and Edge tell. Elsewhere pages are fetched on hover and focus. */
const isFast = (): boolean => connection()?.effectiveType === "4g" && !savesData();

const whenIdle = (action: () => void): void => {
  if (typeof requestIdleCallback === "function") requestIdleCallback(action, { timeout: 2000 });
  else setTimeout(action, 200);
};

/** One observer for all links of an app. */
const observers = new WeakMap<Router, IntersectionObserver>();
const observerFor = (router: Router): IntersectionObserver => {
  let observer = observers.get(router);
  if (!observer) {
    observer = new IntersectionObserver((entries, self) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        self.unobserve(target);
        // Its data waits until the person points at the link: a list may show dozens of them.
        whenIdle(() => router.prefetch((target as HTMLAnchorElement).href, { codeOnly: true }));
      }
    });
    observers.set(router, observer);
  }
  return observer;
};

/** Fetches the code of a page once a link to it is in view, on fast connections. */
export const prefetchWhenVisible = (router: Router): Attachment<Router> => ({
  name: "link-prefetch",
  value: router,
  setup: (link) => {
    if (typeof IntersectionObserver === "undefined" || !isFast()) return;
    const observer = observerFor(router);
    observer.observe(link);
    return () => observer.unobserve(link);
  },
});
