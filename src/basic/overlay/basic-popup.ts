import type { ElementRef } from "../../host/types.ts";
import type { Content } from "../../runtime/composer.ts";
import type { WithModifier } from "../../foundation/element.ts";
import { closeWhenLeft, holdFocus } from "./hold-focus.ts";
import { plain, usePlainCss } from "./plain.ts";
import type { Point } from "./popup-anchor.ts";
import type { PopupPlacement } from "./popup-position.ts";
import { PopupSurface, type PopupMotion } from "./popup-surface.ts";
import { rememberPresence } from "./presence.ts";

/** Where a popup belongs: an element, or a place in the window such as the clientX and clientY of an event. */
export type PopupAnchor = ElementRef<any> | Point;
const isPoint = (anchor: PopupAnchor | undefined): anchor is Point => anchor !== undefined && "x" in anchor;
/** The two kinds of anchor, as PopupSurface wants them. */
export const anchorOf = (anchor: PopupAnchor | undefined) =>
  (isPoint(anchor) ? { point: anchor } : anchor ? { anchor: () => anchor.current } : {});

export interface BasicPopupProps extends WithModifier, PopupPlacement, PopupMotion {
  expanded: boolean;
  /** Escape or a press outside. */
  onDismissRequest: () => void;
  /** Name for screen readers. */
  label: string;
  /** An element, or a point `{ x, y }` in the window. The default is the element around it, as in Compose. */
  anchor?: PopupAnchor;
  /** "dialog" for something with controls: the focus moves in, and back when it closes. "none" only informs. */
  focus?: "dialog" | "none";
  matchAnchorWidth?: boolean;
  /** In px. Content that is taller scrolls. */
  maxHeight?: number;
  dismissOnEscape?: boolean;
  dismissOnClickOutside?: boolean;
}

/**
 * A box without a look next to an element or at a point, on top of everything else, dialogs included. It moves to the
 * other side when there is no room, and along with its anchor while the page scrolls.
 */
export const BasicPopup = (p: BasicPopupProps, content: Content): void => {
  const presence = rememberPresence(p.expanded);
  if (!presence) return;
  usePlainCss();
  const takesFocus = p.focus !== "none";
  PopupSurface({
    open: p.expanded, presence, onDismiss: p.onDismissRequest, side: p.side, align: p.align, gap: p.gap, ...anchorOf(p.anchor),
    matchAnchorWidth: p.matchAnchorWidth, maxHeight: p.maxHeight, enter: p.enter, exit: p.exit, animationSpec: p.animationSpec,
    dismissOnEscape: p.dismissOnEscape, dismissOnClickOutside: p.dismissOnClickOutside,
    modifier: plain.then(p.modifier),
    attrs: { role: takesFocus ? "dialog" : "group", "aria-label": p.label, tabindex: takesFocus ? -1 : null },
    on: takesFocus ? closeWhenLeft(p.expanded, p.onDismissRequest) : undefined,
    onShown: takesFocus ? holdFocus : undefined,
  }, content);
};
