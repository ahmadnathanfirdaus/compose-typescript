import type { Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberId } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import type { PopupPlacement } from "./popup-position.ts";
import { PopupSurface, type PopupMotion } from "./popup-surface.ts";
import { rememberPresence } from "./presence.ts";
import { TooltipController } from "./tooltip-controller.ts";

export interface TooltipSurfaceProps extends WithModifier, PopupPlacement, PopupMotion {
  /** What it says. Screen readers read it after the name of the element. */
  text: string;
  /** Draws the inside of the box. The text by default. */
  tooltip?: Content;
  /** For a box with buttons or links: its name for screen readers. They can be reached with the mouse and the Tab key. */
  label?: string;
  /** How long the mouse has to rest on the element. */
  openDelayMillis?: number;
}

/** Decides when a tooltip shows, and connects it with its element. BasicTooltip is the public side of it. */
export const TooltipSurface = (p: TooltipSurfaceProps, content: Content): void => {
  const id = rememberId("tooltip");
  const around = rememberElementRef();
  const anchor = () => around.current?.firstElementChild as HTMLElement | null | undefined;
  const { text, label, openDelayMillis = 500 } = p;
  const controller = remember(openDelayMillis, () => new TooltipController(() => document.getElementById(id), () => openDelayMillis));
  const open = controller.open.value;

  // Has no box of its own, so it does not change the layout around the element.
  Element("span", { ref: around, modifier: Modifier.css({ display: "contents", "-webkit-touch-callout": "none" }).attr("data-k-through", ""), on: controller.events }, () => {
    content();
    const presence = rememberPresence(open);
    if (!presence) return;
    PopupSurface({
      open, presence, onDismiss: () => controller.set(false), anchor, side: p.side ?? "top", align: p.align ?? "center", gap: p.gap, takesPress: false,
      enter: p.enter, exit: p.exit, animationSpec: p.animationSpec, modifier: p.modifier,
      attrs: { id, role: label ? "dialog" : "tooltip", "aria-label": label },
    }, p.tooltip ?? (() => Element("span", { text })));
  });
  DisposableEffect(open, text, () => {
    const element = open ? anchor() : null;
    // What the element already says by itself is not repeated.
    if (!element || (element.getAttribute("aria-label") ?? element.textContent)?.trim() === text) return;
    const before = element.getAttribute("aria-describedby");
    element.setAttribute("aria-describedby", before ? `${before} ${id}` : id);
    return () => (before ? element.setAttribute("aria-describedby", before) : element.removeAttribute("aria-describedby"));
  });
  DisposableEffect(controller, () => () => controller.stop());
};
