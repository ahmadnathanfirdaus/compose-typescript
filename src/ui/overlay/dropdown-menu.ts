import type { Content, WithModifier } from "../../framework.ts";
import { MenuSurface, rememberPresence } from "../../building-blocks/index.ts";
import { floating, floatingMotion } from "./popup-surface.ts";
import { useTouchCss } from "./touch-size.ts";

export interface DropdownMenuProps extends WithModifier {
  expanded: boolean;
  onDismissRequest: () => void;
  label: string;
  align?: "start" | "end";
}

export const menuLook = floating.css({ display: "grid", "align-content": "start" }).widthIn({ min: 180 }).padding(6).borderRadius(10);

/**
 * Place it inside a Box together with its trigger, just like in Compose, and give the trigger the attribute
 * aria-haspopup="menu". The menu is always on top of the page and moves to the other side when there is no room.
 */
export const DropdownMenu = (p: DropdownMenuProps, content: Content): void => {
  const presence = rememberPresence(p.expanded);
  if (!presence) return;
  useTouchCss();
  MenuSurface({
    expanded: p.expanded, onDismissRequest: p.onDismissRequest, label: p.label, presence, side: "bottom", align: p.align, gap: 6, ...floatingMotion,
    modifier: menuLook.then(p.modifier), takesFocus: () => true,
  }, content);
};
