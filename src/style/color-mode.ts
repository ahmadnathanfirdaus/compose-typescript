import { DisposableEffect } from "../runtime/effects.ts";
import { mutableStateOf } from "../runtime/state.ts";

export type ColorMode = "system" | "light" | "dark";
const STORAGE_KEY = "compose-typescript-color-mode";

/** Placed in <head> so the chosen colors show from the first paint, without a flash. */
export const COLOR_MODE_SCRIPT =
  `try{var m=localStorage.getItem("${STORAGE_KEY}");if(m==="light"||m==="dark")document.documentElement.dataset.theme=m}catch(e){}`;

/** The same as the script. The dev server sends a page without it. */
export const showSavedColorMode = (): void => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
  } catch {
    // Storage can be blocked by the browser.
  }
};

const mode = mutableStateOf<ColorMode>("system");
let restored = false;

const restore = (): void => {
  if (restored) return;
  restored = true;
  const saved = document.documentElement.dataset.theme;
  if (saved === "light" || saved === "dark") mode.value = saved;
};

export const setColorMode = (next: ColorMode): void => {
  mode.value = next;
  if (next === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage can be blocked by the browser; the choice still applies until the page is closed.
  }
};

/** Active color mode. Stays "system" until the page is ready, to match the exported HTML. */
export const rememberColorMode = (): ColorMode => {
  DisposableEffect(true, restore);
  return mode.value;
};
