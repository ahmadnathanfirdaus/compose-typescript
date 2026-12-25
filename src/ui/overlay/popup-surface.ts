import { fadeIn, fadeOut, slideIn, slideOut } from "../../animation/enter-exit.ts";
import type { ElementRef } from "../../host/types.ts";
import type { Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import type { State } from "../../runtime/state.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { isInLayerAbove, isTopLayer, pushLayer } from "./layers.ts";
import { followAnchor } from "./popup-anchor.ts";
import type { PhysicalSide, PopupPlacement } from "./popup-position.ts";
import { AnimatedPart, rememberWhileOpen, type Presence } from "./presence.ts";

/** What menus, tooltips, and lists of suggestions have in common. */
export interface PopupSurfaceProps extends WithModifier, PopupPlacement {
  open: boolean;
  /** From rememberPresence() of the caller, which only gets here while there is something to show. */
  presence: Presence;
  onDismiss: () => void;
  /** The element it belongs to. The default is the parent element. */
  anchor?: () => HTMLElement | null | undefined;
  matchAnchorWidth?: boolean;
  maxHeight?: number;
  dismissOnEscape?: boolean;
  dismissOnClickOutside?: boolean;
  attrs?: Record<string, string | number | null | undefined>;
  on?: Record<string, (event: any) => void>;
  /** Runs once it is in place. `focused` had the focus before. The result runs when it closes. */
  onShown?: (popup: HTMLElement, focused: Element | null) => (() => void) | void;
}

/** Colors and shadow of everything that floats next to something. */
export const floating = Modifier.background(Colors.surface).border(1, Colors.outline).borderRadius(Shapes.medium).shadow("0 12px 32px rgb(0 0 0 / 0.16)");

// Popovers have styles of their own in every browser, so all of them are set here.
const base = Modifier.position("fixed").zIndex(60).margin(0)
  .css({ inset: "auto", width: "max-content", "max-width": "calc(100vw - 16px)", height: "auto", color: Colors.onSurface, overflow: "auto", "overscroll-behavior": "contain" });

const OFFSET = 8;
const towardAnchor = (side: PhysicalSide) => () =>
  ({ x: side === "left" ? -OFFSET : side === "right" ? OFFSET : 0, y: side === "top" ? -OFFSET : side === "bottom" ? OFFSET : 0 });

class PopupController {
  readonly part = new AnimatedPart();
  private side: PhysicalSide = "bottom";
  /** The element that is above the page now. */
  private raised: HTMLElement | null = null;

  constructor(private readonly latest: State<PopupSurfaceProps>) {}

  get ref(): ElementRef { return this.part.ref; }

  show(): (() => void) | undefined {
    const popup = this.part.ref.current!;
    const anchor = this.latest.value.anchor?.() ?? popup.parentElement;
    if (!anchor) return;
    this.latest.value.presence.stay();
    popup.inert = false;
    // The browser moves the focus to something with autofocus as soon as the popover shows.
    const focused = document.activeElement;
    // Opened again while it was still leaving: it is on top already.
    if (this.raised !== popup) popup.showPopover?.();
    this.raised = popup;
    const read = () => {
      const { side = "bottom", align = "start", gap = 6, matchAnchorWidth } = this.latest.value;
      return { side, align, gap, matchAnchorWidth };
    };
    const stopFollowing = followAnchor(popup, anchor, read, (side) => { this.side = side; });
    const removeLayer = pushLayer(popup);
    const controller = new AbortController();
    this.listen(popup, anchor, controller.signal);
    const onHidden = this.latest.value.onShown?.(popup, focused);
    this.part.enter(fadeIn().plus(slideIn(towardAnchor(this.side))), "fast");

    return () => {
      controller.abort();
      removeLayer();
      onHidden?.();
      this.leave(popup, stopFollowing);
    };
  }

  private listen(popup: HTMLElement, anchor: HTMLElement, signal: AbortSignal): void {
    const dismiss = () => this.latest.value.onDismiss();
    // Before anything else sees the key: a dialog around it must not close as well.
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || e.isComposing || !isTopLayer(popup) || this.latest.value.dismissOnEscape === false) return;
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    }, { signal, capture: true });
    document.addEventListener("pointerdown", (e) => {
      const target = e.target as Node;
      if (this.latest.value.dismissOnClickOutside === false || popup.contains(target) || isInLayerAbove(popup, target)) return;
      // A press on what opened it is left to that button, which would open it right away again.
      if (!anchor.contains(target) && !popup.parentElement?.contains(target)) dismiss();
    }, { signal });
  }

  private leave(popup: HTMLElement, stopFollowing: () => void): void {
    const { presence } = this.latest.value;
    const gone = () => {
      stopFollowing();
      this.raised = null;
    };
    if (typeof popup.showPopover !== "function" || !popup.isConnected) {
      gone();
      return presence.remove();
    }
    popup.inert = true;
    // Popups opened from this one are on top by themselves, so they do not fade along with it.
    for (const nested of popup.querySelectorAll<HTMLElement>("[popover]")) nested.hidePopover();
    void presence.leave([this.part.exit(fadeOut().plus(slideOut(towardAnchor(this.side))), "fast")], gone);
  }
}

/** Something that floats next to an element: above everything else on the page, and always within the screen. */
export const PopupSurface = (p: PopupSurfaceProps, content: Content): void => {
  const latest = rememberUpdatedState(p);
  const popup = remember(() => new PopupController(latest));
  const shown = rememberWhileOpen(p.open, { modifier: p.modifier, attrs: p.attrs, content });
  Element("div", { ref: popup.ref, modifier: base.heightIn({ max: p.maxHeight }).then(shown.modifier), attrs: { popover: "manual", ...shown.attrs }, on: p.on }, shown.content);
  DisposableEffect(p.open, () => (p.open ? popup.show() : undefined));
};
