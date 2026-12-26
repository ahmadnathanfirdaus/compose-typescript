import type { Content } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import type { WithModifier } from "../../foundation/element.ts";
import type { Point } from "./popup-anchor.ts";
import type { PopupPlacement } from "./popup-position.ts";
import { PopupSurface, type PopupMotion } from "./popup-surface.ts";
import type { Presence } from "./presence.ts";
import { buttonOf, FIRST, menuItems, MenuKeys, setOpener } from "./menu-keys.ts";

export interface MenuSurfaceProps extends WithModifier, PopupPlacement, PopupMotion {
  expanded: boolean;
  onDismissRequest: () => void;
  /** Name for screen readers. */
  label: string;
  presence: Presence;
  anchor?: () => HTMLElement | null | undefined;
  point?: Point;
  maxHeight?: number;
  /** Whether the first item gets the focus. Not for a submenu that opened because the mouse is over it. */
  takesFocus: () => boolean;
  /** Lets the menu itself have the focus when it has no items to use. */
  focusable?: boolean;
  /** Keys before the menu itself looks at them. Return true when handled. */
  onKey?: (e: KeyboardEvent) => boolean;
}

/** Shared by menus and their submenus. */
export const MenuSurface = (p: MenuSurfaceProps, content: Content): void => {
  const keys = remember(() => new MenuKeys());
  PopupSurface({
    open: p.expanded, presence: p.presence, onDismiss: p.onDismissRequest, side: p.side, align: p.align, gap: p.gap, anchor: p.anchor, point: p.point,
    maxHeight: p.maxHeight, enter: p.enter, exit: p.exit, animationSpec: p.animationSpec, modifier: p.modifier,
    attrs: { role: "menu", "aria-label": p.label, ...(p.focusable && { tabindex: -1 }) },
    on: {
      keydown: (e: KeyboardEvent) => {
        const menu = e.currentTarget as HTMLElement;
        // Keys of a submenu pass through here too.
        if (e.defaultPrevented || (e.target as HTMLElement).closest("[role=menu]") !== menu) return;
        if (e.key === "Tab") return p.onDismissRequest();
        if (p.onKey?.(e) || keys.handle(menu, e)) e.preventDefault();
      },
    },
    onShown: (menu, focused) => {
      const before = focused as HTMLElement | null;
      const anchor = p.anchor?.();
      // Safari does not focus a button on click, so look for the button before trusting the focused element.
      const opener = p.point ? before : anchor?.matches("[aria-haspopup=menu]") ? anchor : buttonOf(menu) ?? before;
      setOpener(menu, opener);
      const items = menuItems(menu);
      const first = items.find((item) => item.hasAttribute(FIRST));
      if (p.takesFocus()) (first ?? items[0] ?? (p.focusable ? menu : undefined))?.focus({ preventScroll: !first });
      return () => {
        if (menu.contains(document.activeElement)) opener?.focus({ preventScroll: true });
      };
    },
  }, content);
};
