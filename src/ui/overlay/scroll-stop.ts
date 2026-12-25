import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { FOCUSABLE } from "../../style/modifier/focus.ts";

const start = (el: HTMLElement): (() => void) | void => {
  if (typeof ResizeObserver === "undefined") return;
  const update = () => {
    const needsStop = el.scrollHeight > el.clientHeight + 1 && !el.querySelector(FOCUSABLE);
    if (needsStop) el.setAttribute("tabindex", "0");
    else el.removeAttribute("tabindex");
  };
  const observer = new ResizeObserver(update);
  for (const box of [el, ...el.children]) observer.observe(box);
  return () => observer.disconnect();
};

/**
 * A part of only text that scrolls gets a Tab stop, so the arrow keys can move it. Chrome and Firefox do that by
 * themselves, Safari does not. With a link or button inside, the arrow keys work from there.
 */
export const scrollStop = (): ModifierChain => Modifier.attach({ name: "scrollStop", value: null, setup: start });
