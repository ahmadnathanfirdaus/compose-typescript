import { DisposableEffect } from "../../runtime/effects.ts";
import { rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { Element } from "../element.ts";

export interface OnVisibleProps {
  /** Starts watching again when this changes, e.g. the cursor of the next page. */
  watch: unknown;
  /** How far ahead of the screen edge to react, as a CSS margin. */
  margin?: string;
}
/** Calls `action` once this spot scrolls into view. Put it after a list to load the next page. */
export const OnVisible = (p: OnVisibleProps, action: () => void): void => {
  const ref = rememberElementRef();
  const latest = rememberUpdatedState(action);
  Element("div", { ref, attrs: { "aria-hidden": "true" } });
  DisposableEffect(p.watch, () => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      latest.value();
    }, { rootMargin: p.margin ?? "600px" });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  });
};
