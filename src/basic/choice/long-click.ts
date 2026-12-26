import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { pointerScope } from "../../style/modifier/pointer-input.ts";
import { detectTapGestures } from "../../style/modifier/tap.ts";

const start = (el: HTMLElement, read: () => () => void) => {
  const controller = new AbortController();
  const run = () => { if (!el.matches(":disabled,[aria-disabled=true]")) read()(); };
  detectTapGestures(pointerScope(el, controller.signal), { onLongPress: run });
  el.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !e.shiftKey) return;
    // Otherwise the browser makes a click of it.
    e.preventDefault();
    if (!e.repeat) run();
  }, { signal: controller.signal });
  return () => controller.abort();
};

/** A second action for a real <button>: long press, right click, the menu key, Shift+F10, or Shift+Enter. */
export const longClick = (onLongClick: () => void, label?: string): ModifierChain =>
  // Holding a finger down would select text or open the menu of the system.
  Modifier.css({ "user-select": "none", "-webkit-user-select": "none", "-webkit-touch-callout": "none" })
    .attrs({ "aria-description": label, "aria-keyshortcuts": "Shift+Enter" })
    .attach<() => void>({ name: "longClick", value: onLongClick, setup: start });
