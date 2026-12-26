import { BasicMenu, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { lookFor, provideLooks, type Look } from "../look/customize.ts";
import { floatingLook, floatingMotion, type FloatingColors } from "./popup-surface.ts";
import { rememberOpened } from "./remember-opened.ts";

/** Its submenus look the same. */
export interface DropdownMenuLook extends Look<FloatingColors> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { dropdownMenu: DropdownMenuLook }
}

export interface DropdownMenuProps extends WithModifier, DropdownMenuLook {
  expanded: boolean;
  onDismissRequest: () => void;
  label: string;
  align?: "start" | "end";
}

const PADDING = 6;
/** Of a menu or a submenu, as the components around it say. */
export const menuLook = (own: DropdownMenuLook = {}): ModifierChain => floatingLook(lookFor("dropdownMenu", own), PADDING).widthIn({ min: 180 });

/**
 * Place it inside a Box together with its trigger, just like in Compose, and give the trigger the attribute
 * aria-haspopup="menu". The menu is always on top of the page and moves to the other side when there is no room.
 */
export const DropdownMenu = (p: DropdownMenuProps, content: Content): void => {
  if (!rememberOpened(p.expanded)) return;
  const { shape, textStyle, contentPadding, colors } = p;
  const own = shape !== undefined || textStyle || contentPadding !== undefined || colors;
  BasicMenu({
    expanded: p.expanded, onDismissRequest: p.onDismissRequest, label: p.label, align: p.align, gap: 8, ...floatingMotion, modifier: menuLook(p).overrideWith(p.modifier),
  }, own ? () => provideLooks({ dropdownMenu: { shape, textStyle, contentPadding, colors } }, content) : content);
};
