import {
  BasicMenuCheckboxItem, BasicMenuGroup, BasicMenuItem, BasicMenuRadioItem, BasicSubMenu, type BasicMenuActionProps, type BasicMenuLinkProps, type Content, type WithModifier,
} from "../../framework.ts";
import { ListSubheader } from "../list/list-subheader.ts";
import { growFromAnchor } from "../popover/grow-from-anchor.ts";
import { Colors } from "../theme/theme.ts";
import { Typography } from "../typography/typography.ts";
import { itemContent, itemModifier, itemOptions, type MenuItemOptions } from "./item-look.ts";
import { menuModifier, provideMenu } from "./menu-look.ts";

export type { MenuItemDefaults, MenuItemOptions } from "./item-look.ts";
type Own = MenuItemOptions & {
  /** The one that is chosen now. It gets the focus when the menu opens. */
  selected?: boolean;
};
export type MenuItemProps = Own & (Pick<BasicMenuActionProps, "onClick" | "href"> | Pick<BasicMenuLinkProps, "onClick" | "href" | "newTab">);

/**
 * One item of a Menu, a MenuList, or a menu of a Menubar. With `href` it is a link:
 *
 *   MenuItem({ onClick: copy, hint: "Ctrl+C" }, () => { ListItemIcon(() => CopyIcon()); ListItemText("Copy"); });
 */
export const MenuItem = (props: MenuItemProps, content: Content): void => {
  const p = itemOptions(props);
  const { enabled, selected } = p;
  const shared = { enabled, autoFocus: selected, modifier: itemModifier(p, selected).attrs({ "aria-current": selected ? "true" : undefined }) };
  const inside = itemContent(p, content);
  if (p.href === undefined) BasicMenuItem({ ...shared, onClick: () => p.onClick?.() }, inside);
  else BasicMenuItem({ ...shared, href: p.href, newTab: (p as BasicMenuLinkProps).newTab, onClick: p.onClick }, inside);
};

export interface MenuCheckboxItemProps extends MenuItemOptions {
  /** Whether it is on. */
  checked: boolean;
  /** A press asks for the other one. */
  onCheckedChange: (checked: boolean) => void;
}
/** Can be on or off by itself, with a mark at its start. The menu stays open until the app closes it. */
export const MenuCheckboxItem = (props: MenuCheckboxItemProps, content: Content): void => {
  const p = itemOptions(props);
  const { checked, onCheckedChange, enabled } = p;
  BasicMenuCheckboxItem({ checked, onCheckedChange, enabled, modifier: itemModifier(p) }, itemContent(p, content, { checked }));
};

export interface MenuRadioItemProps extends MenuItemOptions {
  /** Whether this one is chosen. */
  selected: boolean;
  /** Chooses it. */
  onClick: () => void;
}
/** One choice out of several, with a mark at its start. Put the choices into a MenuGroup. */
export const MenuRadioItem = (props: MenuRadioItemProps, content: Content): void => {
  const p = itemOptions(props);
  const { selected, onClick, enabled } = p;
  BasicMenuRadioItem({ selected, onClick, enabled, modifier: itemModifier(p) }, itemContent(p, content, { checked: selected }));
};

export interface MenuGroupProps extends WithModifier {
  /** What the items have in common. Stands above them, and is read aloud. */
  label: string;
  /** Only tells screen readers what the items are together. */
  hideLabel?: boolean;
}
/** Items that belong together, with a heading above them that looks like a ListSubheader. */
export const MenuGroup = ({ label, hideLabel, modifier }: MenuGroupProps, content: Content): void => {
  BasicMenuGroup({ label, heading: hideLabel ? undefined : (text) => ListSubheader(text, { as: "div", disableSticky: true }), modifier }, content);
};

export interface SubMenuProps extends MenuItemOptions {
  /** The name of the menu it opens, and the text of the item. */
  label: string;
  /** Draws the item, e.g. with an icon. Default: the label */
  item?: Content;
}
/** An item that opens another menu beside it, or below it on narrow screens: with a press, the mouse, or the arrow key that points to it. */
export const SubMenu = (props: SubMenuProps, content: Content): void => {
  const p = itemOptions(props);
  const { label, item = () => Typography(label) } = p;
  BasicSubMenu({
    label, enabled: p.enabled, ...growFromAnchor("start"), modifier: itemModifier(p).expanded((m) => m.css({ "background-color": Colors.actionHover })), menuModifier: menuModifier(),
    item: itemContent(p, item, { opens: true }),
  }, () => provideMenu({}, content, true));
};
