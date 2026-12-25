import type { Content } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import type { WithModifier } from "../element.ts";
import { MenuKeys, menuItems } from "./menu-keys.ts";
import { floating, PopupSurface } from "./popup-surface.ts";
import { rememberPresence, type Presence } from "./presence.ts";
import { useTouchCss } from "./touch-size.ts";

export interface DropdownMenuProps extends WithModifier {
  expanded: boolean;
  onDismissRequest: () => void;
  label: string;
  align?: "start" | "end";
}

const menuLook = floating.css({ display: "grid", "align-content": "start" }).widthIn({ min: 180 }).padding(6).borderRadius(10);

/**
 * Place it inside a Box together with its trigger, just like in Compose, and give the trigger the attribute
 * aria-haspopup="menu". The menu is always on top of the page and moves to the other side when there is no room.
 */
export const DropdownMenu = (p: DropdownMenuProps, content: Content): void => {
  const presence = rememberPresence(p.expanded);
  if (presence) MenuSurface({ ...p, presence, side: "bottom", takesFocus: () => true }, content);
};

export interface MenuSurfaceProps extends DropdownMenuProps {
  presence: Presence;
  side: "bottom" | "end";
  gap?: number;
  /** Whether the first item gets the focus. Not for a submenu that opened because the mouse is over it. */
  takesFocus: () => boolean;
  /** Keys before the menu itself looks at them. Return true when handled. */
  onKey?: (e: KeyboardEvent) => boolean;
}

/** Shared by the menu and its submenus. */
export const MenuSurface = (p: MenuSurfaceProps, content: Content): void => {
  useTouchCss();
  const keys = remember(() => new MenuKeys());
  PopupSurface({
    open: p.expanded, presence: p.presence, onDismiss: p.onDismissRequest, side: p.side, align: p.align, gap: p.gap ?? 6,
    modifier: menuLook.then(p.modifier),
    attrs: { role: "menu", "aria-label": p.label },
    on: {
      keydown: (e: KeyboardEvent) => {
        const menu = e.currentTarget as HTMLElement;
        // Keys of a submenu pass through here too.
        if (e.defaultPrevented || (e.target as HTMLElement).closest("[role=menu]") !== menu) return;
        if (e.key === "Tab") return p.onDismissRequest();
        if (p.onKey?.(e) || keys.handle(menu, e)) e.preventDefault();
      },
    },
    onShown: (menu) => {
      // Safari does not focus a button on click, so look for the trigger before trusting the focused element.
      const opener = menu.parentElement?.querySelector<HTMLElement>("[aria-haspopup=menu]") ?? (document.activeElement as HTMLElement | null);
      if (p.takesFocus()) menuItems(menu)[0]?.focus({ preventScroll: true });
      return () => {
        if (menu.contains(document.activeElement)) opener?.focus({ preventScroll: true });
      };
    },
  }, content);
};
