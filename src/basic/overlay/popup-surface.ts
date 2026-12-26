import type { EnterTransition, ExitTransition } from "../../animation/enter-exit.ts";
import type { Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import type { State } from "../../runtime/state.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { holds } from "./holds.ts";
import { isInLayerAbove, isTopLayer, pushLayer } from "./layers.ts";
import { elementAt, followAnchor, type Point } from "./popup-anchor.ts";
import type { PhysicalSide, PopupPlacement } from "./popup-position.ts";
import { AnimatedPart, rememberWhileOpen, type Presence, type OverlaySpec } from "./presence.ts";

/** What menus, tooltips, and lists of suggestions have in common. */
export interface PopupSurfaceProps extends WithModifier, PopupPlacement, PopupMotion {
  open: boolean;
  /** From rememberPresence() of the caller, which only gets here while there is something to show. */
  presence: Presence;
  onDismiss: () => void;
  /** The element it belongs to. The default is the parent element. */
  anchor?: () => HTMLElement | null | undefined;
  /** Belongs to this place in the window instead, and moves along with what is there. */
  point?: Point;
  matchAnchorWidth?: boolean;
  maxHeight?: number;
  dismissOnEscape?: boolean;
  dismissOnClickOutside?: boolean;
  /** true when a press next to the anchor closes it, also inside the parent element. */
  onlyAnchorKeepsOpen?: boolean;
  /** false for one that only informs: a press that closes it also does what it was meant for. */
  takesPress?: boolean;
  attrs?: Record<string, string | number | null | undefined>;
  on?: Record<string, (event: any) => void>;
  /** Runs once it is in place. `focused` had the focus before. The result runs when it closes. */
  onShown?: (popup: HTMLElement, focused: Element | null) => (() => void) | void;
}

export interface PopupMotion {
  /** How it comes in and leaves. Without these it is there at once, and gone at once. A function gets the side of the anchor it is on. */
  enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition);
  exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition);
  /** For transitions that do not bring one. */
  animationSpec?: OverlaySpec;
}

// Popovers have styles of their own in every browser, so all of them are set here.
const base = Modifier.position("fixed").zIndex(60).margin(0)
  .css({ inset: "auto", width: "max-content", "max-width": "calc(100vw - 16px)", height: "auto", color: "inherit", overflow: "auto", "overscroll-behavior": "contain" });

class PopupController {
  readonly part = new AnimatedPart();
  private side: PhysicalSide = "bottom";
  /** The element that is above the page now. */
  private raised: HTMLElement | null = null;
  private stopFollowing: (() => void) | undefined;

  constructor(private readonly latest: State<PopupSurfaceProps>) {}

  show(): (() => void) | undefined {
    const popup = this.part.ref.current!;
    const { point } = this.latest.value;
    const anchor = (point ? elementAt(point) : this.latest.value.anchor?.()) ?? popup.parentElement;
    if (!anchor) return;
    this.latest.value.presence.stay();
    popup.inert = false;
    // The browser moves the focus to something with autofocus as soon as the popover shows.
    const focused = document.activeElement;
    // Opened again while it was still leaving: it is on top already.
    if (this.raised !== popup) popup.showPopover?.();
    this.raised = popup;
    const read = () => {
      const { side = "bottom", align = "start", gap = 0, matchAnchorWidth } = this.latest.value;
      return { side, align, gap, matchAnchorWidth };
    };
    // When it is opened again while leaving, it may belong somewhere else now.
    this.stopFollowing?.();
    this.stopFollowing = followAnchor(popup, anchor, read, (side) => { this.side = side; }, point);
    const { dismissOnClickOutside, takesPress } = this.latest.value;
    const removeLayer = pushLayer(popup, dismissOnClickOutside !== false && takesPress !== false);
    const controller = new AbortController();
    this.listen(popup, anchor, controller.signal);
    const onHidden = this.latest.value.onShown?.(popup, focused);
    const { enter, animationSpec } = this.latest.value;
    this.part.enter(typeof enter === "function" ? enter(this.side) : enter, animationSpec);

    return () => {
      controller.abort();
      removeLayer();
      onHidden?.();
      this.leave(popup);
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
      const { point, onlyAnchorKeepsOpen } = this.latest.value;
      // A press on what opened it is left to that button, which would open it right away again.
      const isOnOpener = !point && (anchor.contains(target) || (!onlyAnchorKeepsOpen && popup.parentElement?.contains(target)));
      if (!isOnOpener) dismiss();
    }, { signal });
  }

  private leave(popup: HTMLElement): void {
    const { presence, exit, animationSpec } = this.latest.value;
    const gone = () => {
      this.stopFollowing?.();
      this.stopFollowing = undefined;
      this.raised = null;
    };
    if (!exit || typeof popup.showPopover !== "function" || !popup.isConnected) {
      if (popup.isConnected) popup.hidePopover?.();
      gone();
      return presence.remove();
    }
    popup.inert = true;
    // Popups opened from this one are on top by themselves, so they do not fade along with it.
    for (const nested of popup.querySelectorAll<HTMLElement>("[popover]")) nested.hidePopover();
    void presence.leave([this.part.exit(typeof exit === "function" ? exit(this.side) : exit, animationSpec)], gone);
  }
}

/** Something that floats next to an element: above everything else on the page, and always within the screen. */
export const PopupSurface = (p: PopupSurfaceProps, content: Content): void => {
  const latest = rememberUpdatedState(p);
  const popup = remember(() => new PopupController(latest));
  const shown = rememberWhileOpen(p.open, { modifier: p.modifier, attrs: p.attrs, content });
  Element("div", { modifier: base.heightIn({ max: p.maxHeight }).then(holds(popup.part.ref)).then(shown.modifier), attrs: { popover: "manual", ...shown.attrs }, on: p.on }, shown.content);
  // At another point it opens anew.
  DisposableEffect(p.open, p.point?.x, p.point?.y, () => (p.open ? popup.show() : undefined));
};
