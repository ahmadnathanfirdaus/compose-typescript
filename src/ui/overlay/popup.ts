import type { ElementRef } from "../../host/types.ts";
import type { Content } from "../../runtime/composer.ts";
import type { WithModifier } from "../element.ts";
import type { PopupPlacement } from "./popup-position.ts";
import { rememberPresence } from "./presence.ts";
import { floating, PopupSurface } from "./popup-surface.ts";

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

const FOCUSABLE = "a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex='0']";

/** Moves the focus in, and back to where it was. */
const holdFocus = (popup: HTMLElement, before: Element | null): (() => void) => {
  const focused = before as HTMLElement | null;
  const parent = popup.parentElement;
  // Safari does not focus a button on click, so look for the button that opened this.
  const opener = parent?.contains(focused) ? focused : parent?.querySelector<HTMLElement>(":scope > [aria-haspopup=dialog]") ?? focused;
  const first = popup.querySelector<HTMLElement>("[autofocus]") ?? popup.querySelector<HTMLElement>(FOCUSABLE) ?? popup;
  first.focus({ preventScroll: true });
  return () => {
    if (popup.contains(document.activeElement)) opener?.focus({ preventScroll: true });
  };
};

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
    open: expanded, presence, onDismiss: p.onDismissRequest, side: p.side, align: p.align, gap: p.gap, matchAnchorWidth: p.matchAnchorWidth, maxHeight: p.maxHeight,
    modifier: floating.padding(12).css({ outline: "none" }).then(p.modifier),
    anchor: anchor && (() => anchor.current),
    attrs: { role: takesFocus ? "dialog" : "group", "aria-label": label, tabindex: takesFocus ? -1 : null },
    on: takesFocus ? {
      // Tabbing past the last control goes on with the page, so the popup is no longer needed.
      focusout: (e: FocusEvent) => {
        const to = e.relatedTarget as Node | null;
        if (expanded && to && !(e.currentTarget as HTMLElement).contains(to)) p.onDismissRequest();
      },
    } : undefined,
    onShown: takesFocus ? holdFocus : undefined,
  }, content);
};
