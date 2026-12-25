import type { Content } from "../../runtime/composer.ts";
import { remember, rememberElementRef, rememberId } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Typography } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { Icon } from "../media/media.ts";
import { Text } from "../text/text.ts";
import { MenuSurface } from "./dropdown-menu.ts";
import { menuItems } from "./menu-keys.ts";
import { rememberPresence } from "./presence.ts";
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

const OPEN_DELAY = 120;
const CLOSE_DELAY = 300;

export interface DropdownSubMenuProps extends MenuItemLook {
  /** Text of the item, and the name of the menu it opens. */
  label: string;
}
/** An item that opens another menu beside it, or below it on narrow screens. */
export const DropdownSubMenu = (p: DropdownSubMenuProps, content: Content): void => {
  const expanded = remember(() => mutableStateOf(false));
  const trigger = rememberElementRef();
  const pointer = remember(() => ({ timer: 0, usesKeyboard: false }));
  const set = (open: boolean, usesKeyboard = false) => {
    clearTimeout(pointer.timer);
    pointer.usesKeyboard = usesKeyboard;
    // Already opened by the mouse: the first item still has to get the focus.
    if (open && usesKeyboard && expanded.value) menuItems(trigger.current!.parentElement!.querySelector<HTMLElement>("[role=menu]")!)[0]?.focus();
    expanded.value = open;
  };
  const later = (open: boolean, delay: number) => {
    clearTimeout(pointer.timer);
    pointer.timer = window.setTimeout(() => set(open), delay);
  };
  const isRtl = () => getComputedStyle(trigger.current!).direction === "rtl";

  Element("div", {
    modifier: Modifier.css({ display: "grid" }),
    attrs: { role: "none" },
    on: {
      // The menu it opens is inside this element, so moving to it is not leaving.
      pointerenter: (e) => { if (e.pointerType === "mouse" && p.enabled !== false) later(true, OPEN_DELAY); },
      pointerleave: (e) => { if (e.pointerType === "mouse") later(false, CLOSE_DELAY); },
      focusout: (e) => {
        const to = e.relatedTarget as Node | null;
        if (to && !e.currentTarget.contains(to)) set(false);
      },
    },
  }, () => {
    Item({
      ...p,
      // A click without a pointer comes from Enter or Space.
      onClick: (e) => set(true, e.detail === 0),
      modifier: Modifier.ref(trigger).attr("aria-haspopup", "menu").attr("aria-expanded", String(expanded.value))
        .on("keydown", (e: KeyboardEvent) => {
          if (e.key !== (isRtl() ? "ArrowLeft" : "ArrowRight")) return;
          e.preventDefault();
          set(true, true);
        }).then(p.modifier),
      trailingIcon: () => Icon("M9 6l6 6-6 6", { size: 16, modifier: atEnd.css({ "box-sizing": "content-box" }) }),
    }, () => Text(p.label));
    const presence = rememberPresence(expanded.value);
    if (!presence) return;
    MenuSurface({
      expanded: expanded.value, presence, onDismissRequest: () => set(false), label: p.label, side: "end", gap: 2,
      takesFocus: () => pointer.usesKeyboard,
      onKey: (e) => {
        if (e.key !== (isRtl() ? "ArrowRight" : "ArrowLeft")) return false;
        set(false);
        return true;
      },
    }, content);
  });
};
