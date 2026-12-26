import type { Content } from "../../runtime/composer.ts";
import { rememberId } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { Link } from "../../router/link.ts";
import { anchorOf, type PopupAnchor } from "./basic-popup.ts";
import { FIRST } from "./menu-keys.ts";
import { MenuSurface } from "./menu-surface.ts";
import { plain, usePlainCss } from "./plain.ts";
import type { PopupPlacement } from "./popup-position.ts";
import type { PopupMotion } from "./popup-surface.ts";
import { rememberPresence } from "./presence.ts";
import { rememberSubMenu } from "./remember-submenu.ts";

// One below the other, because the arrow keys go up and down.
const column = Modifier.css({ display: "grid", "align-content": "start" });
const menuBox = plain.then(column);

export interface BasicMenuProps extends WithModifier, PopupPlacement, PopupMotion {
  expanded: boolean;
  onDismissRequest: () => void;
  /** Name for screen readers. */
  label: string;
  /** An element, or a point `{ x, y }` in the window for a menu at the pointer. The default is the element around it. */
  anchor?: PopupAnchor;
  /** In px. A longer menu scrolls. */
  maxHeight?: number;
}

/**
 * A menu without a look. Arrow keys, Home, End, and typing the first letters move through it, and the focus goes back
 * to the button when it closes. Give that button the attribute aria-haspopup="menu".
 */
export const BasicMenu = (p: BasicMenuProps, content: Content): void => {
  const presence = rememberPresence(p.expanded);
  if (!presence) return;
  usePlainCss();
  MenuSurface({
    expanded: p.expanded, onDismissRequest: p.onDismissRequest, label: p.label, presence, side: p.side, align: p.align, gap: p.gap, ...anchorOf(p.anchor),
    maxHeight: p.maxHeight, enter: p.enter, exit: p.exit, animationSpec: p.animationSpec, modifier: menuBox.then(p.modifier), takesFocus: () => true, focusable: true,
  }, content);
};

export interface MenuItemState {
  isEnabled: boolean;
}
interface EveryMenuItemProps extends WithModifier {
  enabled?: boolean;
  /** Gets the focus when the menu opens, instead of the first item. For the one that is chosen now. */
  autoFocus?: boolean;
}
export interface BasicMenuActionProps extends EveryMenuItemProps {
  /** What it does. A menu that the app has opened has to be closed here too. */
  onClick: () => void;
  href?: undefined;
}
/** A real link to another page, for the menu of an account, for example. */
export interface BasicMenuLinkProps extends EveryMenuItemProps {
  /** Makes it a real link. */
  href: string;
  /** Opens `href` in a new tab. */
  newTab?: boolean;
  /** Runs besides, such as to close the menu. */
  onClick?: () => void;
}
export type BasicMenuItemProps = BasicMenuActionProps | BasicMenuLinkProps;

interface ItemProps extends WithModifier {
  onClick: (e: MouseEvent) => void;
  enabled?: boolean;
  autoFocus?: boolean;
  role?: "menuitem" | "menuitemcheckbox" | "menuitemradio";
  checked?: boolean;
}
const Item = (p: ItemProps, content: Content): void => {
  usePlainCss();
  Element("button", {
    modifier: plain.then(p.modifier),
    attrs: {
      type: "button", role: p.role ?? "menuitem", tabindex: -1, disabled: p.enabled === false, [FIRST]: p.autoFocus ? "" : null, "aria-checked": p.checked === undefined ? null : String(p.checked),
    },
    on: { click: p.onClick },
  }, content);
};

/** Close the menu in onClick, by setting `expanded` to false. With `href` it is a link. */
export const BasicMenuItem = (p: BasicMenuItemProps, content: (state: MenuItemState) => void): void => {
  const isEnabled = p.enabled !== false;
  if (p.href === undefined) return Item({ ...p, onClick: () => p.onClick() }, () => content({ isEnabled }));
  // A link cannot be switched off, so without its address it is an item that does nothing.
  if (!isEnabled) return Item({ ...p, onClick: () => {} }, () => content({ isEnabled }));
  usePlainCss();
  const look = Modifier.css({ "text-decoration": "none" }).color("inherit").attrs({ role: "menuitem", tabindex: -1, [FIRST]: p.autoFocus ? "" : undefined });
  Link({ href: p.href, newTab: p.newTab, onClick: p.onClick, modifier: plain.then(look).then(p.modifier) }, () => content({ isEnabled }));
};

export interface BasicMenuCheckboxItemProps extends WithModifier {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  enabled?: boolean;
}
/** Can be on or off by itself. The menu stays open until the app closes it. */
export const BasicMenuCheckboxItem = (p: BasicMenuCheckboxItemProps, content: (state: MenuItemState & { isChecked: boolean }) => void): void => {
  const { checked: isChecked, enabled, modifier } = p;
  Item({ modifier, enabled, role: "menuitemcheckbox", checked: isChecked, onClick: () => p.onCheckedChange(!p.checked) }, () => content({ isChecked, isEnabled: enabled !== false }));
};

export interface BasicMenuRadioItemProps extends BasicMenuActionProps {
  selected: boolean;
}
/** One choice out of several. Put the choices in a BasicMenuGroup. */
export const BasicMenuRadioItem = (p: BasicMenuRadioItemProps, content: (state: MenuItemState & { isSelected: boolean }) => void): void => {
  const { selected: isSelected, enabled, modifier } = p;
  Item({ modifier, enabled, autoFocus: p.autoFocus, role: "menuitemradio", checked: isSelected, onClick: () => p.onClick() }, () => content({ isSelected, isEnabled: enabled !== false }));
};

export interface BasicMenuGroupProps extends WithModifier {
  label: string;
  /** Draws the label above the items. Without it, only screen readers get to know it. */
  heading?: (label: string) => void;
}
/** Items that belong together. */
export const BasicMenuGroup = (p: BasicMenuGroupProps, content: Content): void => {
  const id = rememberId("group");
  const { heading, label } = p;
  Element("div", { modifier: column.then(p.modifier), attrs: { role: "group", ...(heading ? { "aria-labelledby": id } : { "aria-label": label }) } }, () => {
    if (heading) Element("div", { attrs: { id, role: "presentation" } }, () => heading(label));
    content();
  });
};

export interface BasicSubMenuProps extends WithModifier, Omit<PopupPlacement, "side">, PopupMotion {
  /** Text of the item, and the name of the menu it opens. */
  label: string;
  /** Draws the item. Its text by default. */
  item?: (state: MenuItemState & { isExpanded: boolean }) => void;
  enabled?: boolean;
  /** For the menu it opens. `modifier` is for the item. */
  menuModifier?: ModifierChain;
}
/**
 * An item that opens another menu beside it, or below it on narrow screens: with a click, the mouse, or the arrow key
 * that points to it. The mouse may cross other items on its way there.
 */
export const BasicSubMenu = (p: BasicSubMenuProps, content: Content): void => {
  const isEnabled = p.enabled !== false;
  const submenu = rememberSubMenu(isEnabled);
  const isExpanded = submenu.expanded.value;
  Element("div", { modifier: column, attrs: { role: "none" }, on: submenu.events }, () => {
    Item({
      enabled: isEnabled,
      // A click without a pointer comes from Enter or Space.
      onClick: (e) => submenu.set(true, e.detail === 0),
      modifier: submenu.item.attr("aria-haspopup", "menu").attr("aria-expanded", String(isExpanded)).then(p.modifier),
    }, () => {
      if (p.item) p.item({ isEnabled, isExpanded });
      else Element("span", { text: p.label });
    });
    const presence = rememberPresence(isExpanded);
    if (!presence) return;
    MenuSurface({
      expanded: isExpanded, presence, onDismissRequest: () => submenu.set(false), label: p.label, side: "end", align: p.align, gap: p.gap, enter: p.enter, exit: p.exit, animationSpec: p.animationSpec,
      modifier: menuBox.then(p.menuModifier), takesFocus: submenu.takesFocus, onKey: submenu.onMenuKey,
    }, content);
  });
};
