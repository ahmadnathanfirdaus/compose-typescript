import { BasicMenubar, BasicMenubarItem, BasicMenubarMenu, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import type { WithRipple } from "../press/pressable.ts";
import { ripple } from "../press/ripple.ts";
import { growFromAnchor } from "../popover/grow-from-anchor.ts";
import { Colors, dense, Shape } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf, lightDark, tintOf } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { Typography, variantModifier } from "../typography/typography.ts";
import { menuModifier, provideMenu, type MenuDefaults } from "./menu-look.ts";

export interface MenubarDefaults extends Look<"container" | "content" | "border"> {}
export interface MenubarItemDefaults extends Look<"container" | "content" | "border">, WithRipple {}
declare module "../look/customize.ts" {
  interface MaterialComponents {
    menubar: MenubarDefaults;
    /** For those that open a menu and those that do something at once. */
    menubarItem: MenubarItemDefaults;
  }
}
export interface MenubarProps extends WithModifier, MenubarDefaults {
  /** What the menus are for, for screen readers, e.g. "Document". */
  contentDescription: string;
}

/**
 * A bar of menus as in a desktop program:
 *
 *   Menubar({ contentDescription: "Document" }, () => {
 *     MenubarMenu({ label: "File" }, () => {
 *       MenuItem({ onClick: save, hint: "Ctrl+S" }, () => Typography("Save"));
 *       SubMenu({ label: "Share" }, () => MenuItem({ onClick: copyLink }, () => Typography("Copy link")));
 *     });
 *     MenubarItem({ onClick: showHelp }, () => Typography("Help"));
 *   });
 *
 * It is one stop for Tab, and the arrow keys go everywhere. It is for the actions of a tool. The menu of a website is a `<nav>` with links.
 */
export const Menubar = (props: MenubarProps, content: Content): void => {
  const p = { ...props, ...lookFor("menubar", props) };
  const { container = lightDark(Colors.grey100, Colors.grey900), content: color = p.colors?.container && contrastTextOn(p.colors.container), border } = p.colors ?? {};
  let m = forcedEdge().css({ gap: "1px", width: "fit-content", "background-color": container }).borderRadius(Shape.borderRadius);
  if (color) m = m.color(color);
  if (border) m = m.border(1, border);
  BasicMenubar({ label: p.contentDescription, modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, content);
};

const itemLook = (p: MenubarItemDefaults & { enabled?: boolean }): ModifierChain => {
  const { container, content = container ? contrastTextOn(container) : Colors.textSecondary, border } = p.colors ?? {};
  const over = container ? darkToneOf(container) : p.colors?.content ? tintOf(content, "hover") : Colors.actionHover;
  let m = variantModifier("button").css({
    display: "flex", "align-items": "center", "justify-content": "center", "text-transform": "none", "background-color": container ?? "transparent", cursor: "pointer", "outline-offset": "-2px",
    "user-select": "none", "-webkit-user-select": "none", "box-sizing": "border-box",
  }).color(content).widthIn({ min: 64 }).padding({ horizontal: 16, vertical: dense(4) }).borderRadius(Shape.borderRadius)
    .hover((at) => at.css({ "background-color": over })).focus((at) => at.css({ "background-color": container ? over : Colors.actionFocus })).expanded((at) => at.css({ "background-color": container ? over : Colors.actionFocus }))
    .disabled((at) => at.color(Colors.actionDisabled).css({ cursor: "default", "background-color": container ? Colors.actionDisabledBackground : "transparent" }));
  if (border) m = m.border(1, border);
  if (!p.disableRipple) m = m.then(ripple({ pulses: false }));
  return m.overrideWith(lookModifier(p));
};

export interface MenubarMenuProps extends WithModifier, MenubarItemDefaults {
  /** The text in the bar, and the name of the menu. */
  label: string;
  /** false for one that cannot be opened now. */
  enabled?: boolean;
  /** What the menu looks like, where it is not as every Menu. */
  menu?: MenuDefaults;
}
/** One menu of a Menubar. It holds the same items as a Menu, and closes when one of them was chosen. */
export const MenubarMenu = (props: MenubarMenuProps, content: Content): void => {
  const p = { ...props, ...lookFor("menubarItem", props) };
  const { label, enabled, menu = {} } = p;
  BasicMenubarMenu({
    label, enabled, gap: 4, ...growFromAnchor("start"), modifier: itemLook(p).overrideWith(p.modifier), menuModifier: menuModifier(menu).css({ "min-width": "160px" }),
    item: () => InheritText(() => Typography(label)),
  }, () => provideMenu(menu, content));
};

export interface MenubarItemProps extends WithModifier, MenubarItemDefaults {
  /** What it does. */
  onClick: () => void;
  /** false for one that cannot be used now. */
  enabled?: boolean;
}
/** An item of a Menubar that does something at once, instead of opening a menu. */
export const MenubarItem = (props: MenubarItemProps, content: Content): void => {
  const p = { ...props, ...lookFor("menubarItem", props) };
  BasicMenubarItem({ onClick: p.onClick, enabled: p.enabled, modifier: itemLook(p).overrideWith(p.modifier) }, () => InheritText(content));
};
