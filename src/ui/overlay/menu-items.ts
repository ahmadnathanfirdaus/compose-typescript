import {
  BasicMenuCheckboxItem, BasicMenuGroup, BasicMenuItem, BasicMenuRadioItem, BasicSubMenu, widgetCss, mix, Modifier, Icon, type Content, type ModifierChain,
  type WithModifier,
} from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { quiet } from "../look/relief.ts";
import { Colors, Shapes, Sizes, Spacing, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import { contentOn } from "./content-on.ts";
import { menuLook } from "./dropdown-menu.ts";
import { floatingMotion } from "./popup-surface.ts";

/** `icon` is the color of the mark and of the arrow. */
export interface DropdownMenuItemLook extends Look<"container" | "content" | "icon", "check" | "shortcut" | "arrow"> {}
export interface DropdownMenuGroupLook extends Look<"label", "label"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks {
    /** For all kinds of items, also those with a mark and those that open another menu. */
    dropdownMenuItem: DropdownMenuItemLook;
    dropdownMenuGroup: DropdownMenuGroupLook;
  }
}

export interface MenuItemLook extends WithModifier, DropdownMenuItemLook {
  enabled?: boolean;
  leadingIcon?: Content;
  trailingIcon?: Content;
  /** Shown at the end, e.g. "Ctrl+S". The app handles the keys itself. */
  shortcut?: string;
}
export interface DropdownMenuItemProps extends MenuItemLook {
  onClick: () => void;
}

const SHAPE = Modifier.css({ display: "flex", "align-items": "center", gap: "10px", "text-align": "start" })
  .heightIn({ min: Sizes.row }).padding({ horizontal: Spacing.medium, vertical: 6 }).borderRadius(Shapes.small);
const itemLook = (p: MenuItemLook, isSelected?: boolean): ModifierChain => {
  const { container = isSelected ? Colors.selected : undefined, content } = p.colors ?? {};
  const over = container ? mix(Colors.onSurface, 9, container) : mix("currentColor", 9, "transparent");
  let m = SHAPE.then(quiet(over)).focus((x) => x.background(over).css({ "outline-offset": "-2px" }));
  if (container) m = m.background(container);
  if (content ?? p.colors?.container) m = m.color(content ?? contentOn(container!));
  return m.overrideWith(lookModifier(p));
};
const atEnd = Modifier.css({ "margin-inline-start": "auto", "padding-inline-start": "16px", "box-sizing": "content-box" });
const useArrowCss = widgetCss("menu-arrow", ["[data-k-menu-arrow]:dir(rtl){scale:-1 1}"]);

const parts = (p: MenuItemLook, content: Content, checked?: boolean, opens?: boolean) => (): void => {
  const iconColor = p.colors?.icon;
  // The room for the mark is always there, so the texts of a group line up.
  if (checked !== undefined) {
    Icon("M5 12.5l4.5 4.5L19 7.5", {
      size: 20, strokeWidth: 2.5, modifier: Modifier.color(iconColor ?? Colors.primaryText).css({ visibility: checked ? "visible" : "hidden", "flex-shrink": "0" }).overrideWith(p.parts?.check),
    });
  }
  p.leadingIcon?.();
  content();
  if (p.shortcut) Text(p.shortcut, { style: Typography.labelSmall, modifier: atEnd.css({ "white-space": "nowrap" }).color(p.colors?.content ?? Colors.muted).overrideWith(p.parts?.shortcut) });
  if (!opens) return p.trailingIcon?.();
  useArrowCss();
  Icon("M9 6l6 6-6 6", { size: 16, modifier: Modifier.css({ "margin-inline-start": "auto", "flex-shrink": "0" }).color(iconColor ?? p.colors?.content ?? Colors.muted).attr("data-k-menu-arrow", "").overrideWith(p.parts?.arrow) });
};
const withLook = <P extends MenuItemLook>(p: P): P => ({ ...p, ...lookFor("dropdownMenuItem", p) });

/** One action of a menu. */
export const DropdownMenuItem = (props: DropdownMenuItemProps, content: Content): void => {
  const p = withLook(props);
  BasicMenuItem({ onClick: p.onClick, enabled: p.enabled, modifier: itemLook(p).overrideWith(p.modifier) }, parts(p, content));
};

export interface DropdownMenuCheckboxItemProps extends MenuItemLook {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}
/** Can be on or off by itself. The menu stays open until the app closes it. */
export const DropdownMenuCheckboxItem = (props: DropdownMenuCheckboxItemProps, content: Content): void => {
  const p = withLook(props);
  const { checked, onCheckedChange, enabled } = p;
  BasicMenuCheckboxItem({ checked, onCheckedChange, enabled, modifier: itemLook(p).overrideWith(p.modifier) }, parts(p, content, checked));
};

export interface DropdownMenuRadioItemProps extends DropdownMenuItemProps {
  selected: boolean;
}
/** One choice out of several. Put the choices in a DropdownMenuGroup. */
export const DropdownMenuRadioItem = (props: DropdownMenuRadioItemProps, content: Content): void => {
  const p = withLook(props);
  const { selected, onClick, enabled } = p;
  BasicMenuRadioItem({ selected, onClick, enabled, modifier: itemLook(p, selected).overrideWith(p.modifier) }, parts(p, content, selected));
};

export interface DropdownMenuGroupProps extends WithModifier, DropdownMenuGroupLook {
  label: string;
  hideLabel?: boolean;
}
/** Items that belong together, with a heading. */
export const DropdownMenuGroup = (props: DropdownMenuGroupProps, content: Content): void => {
  const p = { ...props, ...lookFor("dropdownMenuGroup", props) };
  const heading = (label: string) => Text(label, {
    style: { ...Typography.labelSmall, ...p.textStyle },
    modifier: Modifier.css({ display: "block" }).color(p.colors?.label ?? Colors.muted).padding(p.contentPadding ?? { horizontal: Spacing.medium, top: 8, bottom: 4 }).overrideWith(p.parts?.label),
  });
  BasicMenuGroup({ label: p.label, heading: p.hideLabel ? undefined : heading, modifier: p.modifier }, content);
};

export interface DropdownSubMenuProps extends MenuItemLook {
  /** Text of the item, and the name of the menu it opens. */
  label: string;
}
/** An item that opens another menu beside it, or below it on narrow screens. */
export const DropdownSubMenu = (props: DropdownSubMenuProps, content: Content): void => {
  const p = withLook(props);
  BasicSubMenu({
    label: p.label, enabled: p.enabled, gap: 10, ...floatingMotion, modifier: itemLook(p).overrideWith(p.modifier), menuModifier: menuLook(),
    item: parts(p, () => Text(p.label), undefined, true),
  }, content);
};
