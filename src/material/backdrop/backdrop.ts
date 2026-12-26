import { DisposableEffect, Modifier, rememberUpdatedState, type Content, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { ZIndex } from "../theme/theme.ts";
import { Fade } from "../transitions/transitions.ts";
import type { MotionOptions } from "../transitions/theme-motion.ts";

export interface BackdropDefaults extends Look<"container" | "content"> {
  /** Lets the page be seen as it is, and only keeps presses away from it. */
  invisible?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { backdrop: BackdropDefaults }
}
export interface BackdropProps extends WithModifier, BackdropDefaults, MotionOptions {
  /** Whether it is there. It fades in and out. */
  open: boolean;
  /** A press anywhere on it, or Escape. */
  onClick?: () => void;
}

/** Half of the light is gone. */
const SHADE = "rgb(0 0 0/.5)";
/**
 * A shade over the whole page, above app bars and drawers, with something in the middle:
 *
 *   Backdrop({ open: isSaving }, () => CircularProgress({ contentDescription: "Saving", color: "inherit" }));
 *
 * It only covers the page. For something that people have to answer, take a Dialog, which also keeps the keyboard and screen readers in it.
 */
export const Backdrop = (props: BackdropProps, content: Content = () => {}): void => {
  const p = { ...props, ...lookFor("backdrop", props) };
  const { open, invisible, onClick, colors = {} } = p;
  let m = Modifier.css({ position: "fixed", inset: "0", display: "flex", "align-items": "center", "justify-content": "center", "z-index": `calc(${ZIndex.drawer} + 1)`, "-webkit-tap-highlight-color": "transparent" })
    .css({ "background-color": invisible ? "transparent" : colors.container ?? SHADE }).color(colors.content ?? (invisible ? "inherit" : "rgb(255 255 255/1)"));
  if (onClick) m = m.on("click", () => onClick());
  const latest = rememberUpdatedState(onClick);
  DisposableEffect(open, () => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented && !e.isComposing) latest.value?.(); };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  });
  Fade(open, content, { timeout: p.timeout, easing: p.easing, modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier) });
};
