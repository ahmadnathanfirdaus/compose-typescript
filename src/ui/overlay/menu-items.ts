import { MenuSurface } from "../../basic/overlay/menu-surface.ts";
import { rememberPresence } from "../../basic/overlay/presence.ts";
import { rememberSubMenu } from "../../basic/overlay/remember-submenu.ts";
import type { Content } from "../../runtime/composer.ts";
import { rememberId } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Typography } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { Icon } from "../media/media.ts";
import { Text } from "../text/text.ts";
import { menuLook } from "./dropdown-menu.ts";
import { floatingMotion } from "./popup-surface.ts";
import { touchSize } from "./touch-size.ts";

export interface MenuItemLook extends WithModifier {
  enabled?: boolean;
  leadingIcon?: Content;
  trailingIcon?: Content;
  /** Shown at the end, e.g. "Ctrl+S". The app handles the keys itself. */
  shortcut?: string;
}
export interface DropdownMenuItemProps extends MenuItemLook {
  onClick: () => void;
}

const itemLook = Modifier
  .css({ display: "flex", "align-items": "center", gap: "10px", border: "0", background: "none", cursor: "pointer", "text-align": "start" })
  .heightIn({ min: touchSize(40) }).padding({ horizontal: 12, vertical: 8 }).borderRadius(6)
  .hover((m) => m.background(Colors.surfaceVariant))
  .focus((m) => m.background(Colors.surfaceVariant).css({ "outline-offset": "-2px" }));
const unavailable = Modifier.alpha(0.5).css({ cursor: "not-allowed" });
const atEnd = Modifier.css({ "margin-inline-start": "auto", "padding-inline-start": "16px" });

interface ItemProps extends MenuItemLook {
  onClick: (e: MouseEvent) => void;
  role?: "menuitem" | "menuitemcheckbox" | "menuitemradio";
  checked?: boolean;
}
const Item = (p: ItemProps, content: Content): void => {
  const { checked, enabled = true } = p;
  Element("button", {
    modifier: itemLook.then(enabled ? undefined : unavailable).then(p.modifier),
    attrs: {
      type: "button", role: p.role ?? "menuitem", tabindex: -1, disabled: !enabled, "aria-checked": checked === undefined ? null : String(checked),
    },
    on: { click: p.onClick },
  }, () => {
    // The room for the mark is always there, so the texts of a group line up.
    if (checked !== undefined) Icon("M5 12.5l4.5 4.5L19 7.5", { size: 18, strokeWidth: 2.25, modifier: Modifier.css({ visibility: checked ? "visible" : "hidden" }) });
    p.leadingIcon?.();
    content();
    if (p.shortcut) Text(p.shortcut, { style: Typography.labelSmall, color: Colors.muted, modifier: atEnd });
    p.trailingIcon?.();
  });
};

export const DropdownMenuItem = (p: DropdownMenuItemProps, content: Content): void => Item({ ...p, onClick: () => p.onClick() }, content);

export interface DropdownMenuCheckboxItemProps extends MenuItemLook {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}
/** Can be on or off by itself. The menu stays open until the app closes it. */
export const DropdownMenuCheckboxItem = (p: DropdownMenuCheckboxItemProps, content: Content): void =>
  Item({ ...p, role: "menuitemcheckbox", onClick: () => p.onCheckedChange(!p.checked) }, content);

export interface DropdownMenuRadioItemProps extends DropdownMenuItemProps {
  selected: boolean;
}
/** One choice out of several. Put the choices in a DropdownMenuGroup. */
export const DropdownMenuRadioItem = (p: DropdownMenuRadioItemProps, content: Content): void =>
  Item({ ...p, role: "menuitemradio", checked: p.selected, onClick: () => p.onClick() }, content);

/** Items that belong together, with a heading. */
export const DropdownMenuGroup = (p: WithModifier & { label: string; hideLabel?: boolean }, content: Content): void => {
  const id = rememberId("group");
  Element("div", {
    modifier: Modifier.css({ display: "grid" }).then(p.modifier),
    attrs: { role: "group", ...(p.hideLabel ? { "aria-label": p.label } : { "aria-labelledby": id }) },
  }, () => {
    if (!p.hideLabel) Text(p.label, { style: Typography.labelSmall, color: Colors.muted, modifier: Modifier.id(id).padding({ horizontal: 12, vertical: 6 }) });
    content();
  });
};

export interface DropdownSubMenuProps extends MenuItemLook {
  /** Text of the item, and the name of the menu it opens. */
  label: string;
}
/** An item that opens another menu beside it, or below it on narrow screens. */
export const DropdownSubMenu = (p: DropdownSubMenuProps, content: Content): void => {
  const submenu = rememberSubMenu(p.enabled !== false);
  const expanded = submenu.expanded.value;
  Element("div", { modifier: Modifier.css({ display: "grid" }), attrs: { role: "none" }, on: submenu.events }, () => {
    Item({
      ...p,
      // A click without a pointer comes from Enter or Space.
      onClick: (e) => submenu.set(true, e.detail === 0),
      modifier: submenu.item.attr("aria-haspopup", "menu").attr("aria-expanded", String(expanded)).then(p.modifier),
      trailingIcon: () => Icon("M9 6l6 6-6 6", { size: 16, modifier: atEnd.css({ "box-sizing": "content-box" }) }),
    }, () => Text(p.label));
    const presence = rememberPresence(expanded);
    if (!presence) return;
    MenuSurface({
      expanded, presence, onDismissRequest: () => submenu.set(false), label: p.label, side: "end", gap: 2, ...floatingMotion,
      modifier: menuLook, takesFocus: submenu.takesFocus, onKey: submenu.onMenuKey,
    }, content);
  });
};
