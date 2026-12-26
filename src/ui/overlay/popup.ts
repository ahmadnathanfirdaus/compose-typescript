import { closeWhenLeft, holdFocus } from "../../basic/overlay/hold-focus.ts";
import type { PopupPlacement } from "../../basic/overlay/popup-position.ts";
import { rememberPresence } from "../../basic/overlay/presence.ts";
import type { ElementRef } from "../../host/types.ts";
import type { Content } from "../../runtime/composer.ts";
import type { WithModifier } from "../element.ts";
import { floating, floatingMotion, PopupSurface } from "./popup-surface.ts";

export interface PopupProps extends WithModifier, PopupPlacement {
  expanded: boolean;
  /** Escape or a click outside. */
  onDismissRequest: () => void;
  /** Name for screen readers. */
  label: string;
  /** The element it belongs to. The default is the element around it, as in Compose. */
  anchor?: ElementRef;
  /** "dialog" for something with controls: the focus moves in, and back when it closes. "none" only informs. */
  focus?: "dialog" | "none";
  matchAnchorWidth?: boolean;
  /** In px. Content that is taller scrolls. */
  maxHeight?: number;
}

/**
 * Content next to an element, on top of everything else. It moves to the other side when there is no room.
 * Place it inside a Box together with what it belongs to, or pass `anchor`.
 */
export const Popup = (p: PopupProps, content: Content): void => {
  const presence = rememberPresence(p.expanded);
  if (!presence) return;
  const { anchor, focus = "dialog", label, expanded } = p;
  const takesFocus = focus === "dialog";
  PopupSurface({
    open: expanded, presence, onDismiss: p.onDismissRequest, side: p.side, align: p.align, gap: p.gap ?? 6, matchAnchorWidth: p.matchAnchorWidth, maxHeight: p.maxHeight, ...floatingMotion,
    modifier: floating.padding(12).css({ outline: "none" }).then(p.modifier),
    anchor: anchor && (() => anchor.current),
    attrs: { role: takesFocus ? "dialog" : "group", "aria-label": label, tabindex: takesFocus ? -1 : null },
    on: takesFocus ? closeWhenLeft(expanded, p.onDismissRequest) : undefined,
    onShown: takesFocus ? holdFocus : undefined,
  }, content);
};
