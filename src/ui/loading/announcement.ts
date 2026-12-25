import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element } from "../element.ts";

/** Off screen, but read by screen readers. Absolute, so it takes no room and no gap in a Column. */
export const visuallyHidden = Modifier.position("absolute").size(1).margin(-1).padding(0)
  .css({ overflow: "hidden", "clip-path": "inset(50%)", "white-space": "nowrap", border: "0" });

/** Long enough to be picked up. Afterwards the words are gone, so nobody finds them again while reading the page. */
const CLEAR_AFTER = 5000;

/**
 * Says `text` once whenever it changes, after what is being read at that moment. Keep it outside of any condition:
 * screen readers only notice changes in an element that was already there. A new `occasion` says the same words again.
 */
export const Announcement = (text: string, occasion?: unknown): void => {
  const spoken = remember(() => mutableStateOf(""));
  Element("div", { modifier: visuallyHidden, attrs: { role: "status", "aria-live": "polite" }, text: spoken.value });
  DisposableEffect(text, occasion, () => {
    spoken.value = text;
    if (!text) return;
    const timer = setTimeout(() => { spoken.value = ""; }, CLEAR_AFTER);
    return () => clearTimeout(timer);
  });
};
