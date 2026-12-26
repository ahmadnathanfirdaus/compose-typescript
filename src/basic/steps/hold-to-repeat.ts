import type { Attachment } from "../../host/types.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";

/** ms until it starts to repeat, and between two times. It gets faster, because a long hold means a long way. */
const DELAY = 400;
const FIRST = 120;
const FASTEST = 30;

const start = (el: HTMLElement, read: () => () => boolean): (() => void) => {
  const controller = new AbortController();
  const { signal } = controller;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hasRepeated = false;

  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const repeat = (wait: number) => {
    hasRepeated = true;
    if (!read()()) return stop();
    timer = setTimeout(() => repeat(Math.max(FASTEST, wait * 0.92)), wait);
  };
  el.addEventListener("pointerdown", (e) => {
    hasRepeated = false;
    stop();
    if (e.button === 0 && e.isPrimary) timer = setTimeout(() => repeat(FIRST), DELAY);
  }, { signal });
  for (const type of ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"]) el.addEventListener(type, stop, { signal });
  window.addEventListener("blur", stop, { signal });
  // One press is a click, so it also comes from the keyboard and from screen readers, and never from a finger that scrolls.
  el.addEventListener("click", () => {
    stop();
    if (!hasRepeated) read()();
    hasRepeated = false;
  }, { signal });
  // A long press on a phone would open a menu and select text.
  el.addEventListener("contextmenu", (e) => { if (hasRepeated || timer) e.preventDefault(); }, { signal });
  return () => {
    controller.abort();
    stop();
  };
};

/** Runs `action` on a click, and again and again while it is held down, until it returns false. */
export const holdToRepeat = (action: () => boolean): ModifierChain => {
  const attachment: Attachment<() => boolean> = { name: "holdToRepeat", value: action, setup: start };
  return Modifier.css({ "touch-action": "manipulation", "user-select": "none", "-webkit-user-select": "none", "-webkit-touch-callout": "none" }).attach(attachment);
};
