import { BasicPopup, type PopupPlacement, type ElementRef, type Content, type WithModifier } from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Spacing } from "../theme/theme.ts";
import { floatingLook, floatingMotion, type FloatingColors } from "./popup-surface.ts";
import { rememberOpened } from "./remember-opened.ts";

export interface PopupLook extends Look<FloatingColors> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { popup: PopupLook }
}

export interface PopupProps extends WithModifier, PopupPlacement, PopupLook {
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
  if (!rememberOpened(p.expanded)) return;
  BasicPopup({ ...p, gap: p.gap ?? 8, ...floatingMotion, modifier: floatingLook(lookFor("popup", p), Spacing.large).overrideWith(p.modifier) }, content);
};
