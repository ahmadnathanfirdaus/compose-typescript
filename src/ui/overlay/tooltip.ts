import type { Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberId } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { swallowNextClick } from "../../style/modifier/pointer-input.ts";
import { Colors, Shapes, Typography } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { Text } from "../text/text.ts";
import type { PopupPlacement } from "./popup-position.ts";
import { rememberPresence } from "./presence.ts";
import { floating, PopupSurface } from "./popup-surface.ts";

const LONG_PRESS = 500;
const LEAVE_DELAY = 150;
const TOUCH_STAY = 1500;
const SLOP = 10;
/** Someone who just read one tooltip gets the next one at once, e.g. along a toolbar. */
const WARM = 400;
let lastClosed = -Infinity;

/** Decides when a tooltip shows, from the mouse, the keyboard, and long presses. */
class TooltipController {
  readonly open = mutableStateOf(false);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private press: { x: number; y: number } | null = null;
  /** The mouse button was used: the person knows what it does, so it stays away until the mouse comes back. */
  private used = false;

  constructor(private readonly popup: () => HTMLElement | null | undefined, private readonly openDelay: () => number) {}

  set(open: boolean): void {
    clearTimeout(this.timer);
    if (!open && this.open.value) lastClosed = performance.now();
    this.open.value = open;
  }
  private later(open: boolean, delay: number): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.set(open), delay);
  }
  stop(): void {
    clearTimeout(this.timer);
  }

  readonly events = {
    pointerover: (e: PointerEvent) => {
      if (e.pointerType === "touch" || staysInside(e) || this.used) return;
      if (this.open.value) return this.stop();
      this.later(true, performance.now() - lastClosed < WARM ? 0 : this.openDelay());
    },
    pointerout: (e: PointerEvent) => {
      if (e.pointerType === "touch" || staysInside(e)) return;
      this.used = false;
      // Long enough to cross the space between the two, because the tooltip itself may be used too.
      this.later(false, LEAVE_DELAY);
    },
    focusin: (e: FocusEvent) => {
      if ((e.target as HTMLElement).matches(":focus-visible")) this.set(true);
    },
    focusout: (e: FocusEvent) => {
      if (!staysInside(e)) this.set(false);
    },
    pointerdown: (e: PointerEvent) => {
      if (this.popup()?.contains(e.target as Node)) return;
      if (e.pointerType !== "touch") {
        this.used = true;
        return this.set(false);
      }
      this.press = { x: e.clientX, y: e.clientY };
      this.later(true, LONG_PRESS);
    },
    pointermove: (e: PointerEvent) => {
      const { press } = this;
      if (press && !this.open.value && Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLOP) this.endPress();
    },
    pointerup: () => {
      if (!this.press) return;
      this.endPress();
      if (!this.open.value) return;
      // The finger was only asking what this is.
      swallowNextClick();
      this.later(false, TOUCH_STAY);
    },
    pointercancel: () => this.press && this.endPress(),
    // Android opens its own menu for the same long press.
    contextmenu: (e: Event) => { if (this.press) e.preventDefault(); },
  };
  private endPress(): void {
    this.press = null;
    clearTimeout(this.timer);
  }
}
const staysInside = (e: MouseEvent | FocusEvent) => (e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null);

interface BoxProps extends PopupPlacement {
  openDelayMillis?: number;
  attrs: { role: string; "aria-label"?: string };
  look: ModifierChain;
  /** Text that the element already says by itself is not repeated. */
  description: string;
}
const TooltipBox = (p: BoxProps, tooltip: Content, content: Content): void => {
  const id = rememberId("tooltip");
  const box = rememberElementRef();
  const anchor = () => box.current?.firstElementChild as HTMLElement | null | undefined;
  const { openDelayMillis = 500 } = p;
  const controller = remember(openDelayMillis, () => new TooltipController(() => document.getElementById(id), () => openDelayMillis));
  const open = controller.open.value;

  // Has no box of its own, so it does not change the layout around the element.
  Element("span", { ref: box, modifier: Modifier.css({ display: "contents", "-webkit-touch-callout": "none" }).attr("data-k-through", ""), on: controller.events }, () => {
    content();
    const presence = rememberPresence(open);
    if (!presence) return;
    PopupSurface({
      open, presence, onDismiss: () => controller.set(false), anchor, side: p.side ?? "top", align: p.align ?? "center", gap: p.gap ?? 6,
      modifier: p.look, attrs: { id, ...p.attrs },
    }, tooltip);
  });
  DisposableEffect(open, p.description, () => {
    const element = open ? anchor() : null;
    if (!element || (element.getAttribute("aria-label") ?? element.textContent)?.trim() === p.description) return;
    const before = element.getAttribute("aria-describedby");
    element.setAttribute("aria-describedby", before ? `${before} ${id}` : id);
    return () => (before ? element.setAttribute("aria-describedby", before) : element.removeAttribute("aria-describedby"));
  });
  DisposableEffect(controller, () => () => controller.stop());
};

export interface TooltipProps extends WithModifier, PopupPlacement {
  text: string;
  openDelayMillis?: number;
}

const readable = Modifier.css({ "white-space": "normal", "text-align": "start", "font-weight": "400", cursor: "default" });
// Browsers draw a border around everything in the top layer.
const plainLook = readable.css({ border: "0" }).background(Colors.inverseSurface).color(Colors.onInverseSurface).borderRadius(Shapes.extraSmall).padding({ horizontal: 8, vertical: 5 })
  .css({ "max-width": "240px" });

/**
 * A few words about the element inside. Shows on hover, keyboard focus, and a long press; Escape hides it.
 * People on phones rarely find it, so do not put anything there that they need.
 */
export const Tooltip = (p: TooltipProps, content: Content): void => {
  TooltipBox({ ...p, attrs: { role: "tooltip" }, description: p.text, look: plainLook.then(p.modifier) }, () => {
    Text(p.text, { style: Typography.labelSmall });
  }, content);
};

export interface RichTooltipProps extends TooltipProps {
  title?: string;
  /** Buttons or links below the text. They can be reached with the mouse and the Tab key. */
  action?: Content;
}
const richLook = readable.then(floating).css({ display: "grid", gap: "6px", "justify-items": "start", width: "min(300px, calc(100vw - 16px))" }).padding(12);

/** A longer explanation, with a title and an action. */
export const RichTooltip = (p: RichTooltipProps, content: Content): void => {
  const attrs = p.action ? { role: "dialog", "aria-label": p.title ?? p.text } : { role: "tooltip" };
  TooltipBox({ ...p, attrs, description: p.text, look: richLook.then(p.modifier) }, () => {
    if (p.title) Text(p.title, { style: Typography.titleSmall });
    Text(p.text, { style: Typography.bodySmall, color: Colors.muted });
    p.action?.();
  }, content);
};
