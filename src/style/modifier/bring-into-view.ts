import type { Attachment } from "../../host/types.ts";

/** Scrolls everything around an element just far enough to show it. Create it with remember(). */
export class BringIntoViewRequester {
  private element: HTMLElement | null = null;
  readonly attachment: Attachment = {
    name: "bringIntoViewRequester+", key: this, value: null,
    setup: (el) => {
      this.element = el;
      return () => {
        if (this.element === el) this.element = null;
      };
    },
  };

  /** Space around the element, e.g. for a sticky header, comes from css({ "scroll-margin": "80px" }). */
  bringIntoView(options: ScrollIntoViewOptions = {}): void {
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    this.element?.scrollIntoView({ block: "nearest", inline: "nearest", behavior, ...options });
  }
}
