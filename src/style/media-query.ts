import { DisposableEffect } from "../runtime/effects.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { remember } from "../runtime/remember.ts";
import { screenFrom, type Breakpoint } from "./breakpoints.ts";

/**
 * Whether a media query applies now, for parts that are made in another way and not only look different. The server knows no screen,
 * so pages are exported with `initial`, and the browser corrects it right after the page is there.
 *
 *   const isPortrait = rememberMediaQuery("(orientation: portrait)");
 */
export const rememberMediaQuery = (query: string, initial = false): boolean => {
  const matches = remember(query, () => mutableStateOf(initial));
  DisposableEffect(query, () => {
    if (typeof matchMedia !== "function") return;
    const list = matchMedia(query);
    const update = () => { matches.value = list.matches; };
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  });
  return matches.value;
};

/**
 * Whether the screen is at least as wide as "sm", "md", "lg", or "xl". What only looks different belongs into CSS: Modifier.md() or
 * visibleIn() are right from the first moment, in exported HTML too.
 */
export const rememberIsScreenFrom = (name: Breakpoint, initial = false): boolean => rememberMediaQuery(screenFrom(name), initial);
