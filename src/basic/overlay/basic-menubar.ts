import type { ElementRef } from "../../host/types.ts";
import { flushSync, type Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { remember, rememberId } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { focusGroup } from "../../style/modifier/focus.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { TypeAhead } from "../tree/tree-keys.ts";
import type { MenuItemState } from "./basic-menu.ts";
import { menuItems } from "./menu-keys.ts";
import { MenuSurface } from "./menu-surface.ts";
import { plain, usePlainCss } from "./plain.ts";
import type { PopupPlacement } from "./popup-position.ts";
import type { PopupMotion } from "./popup-surface.ts";
import { rememberPresence } from "./presence.ts";

/** Which item gets the focus in a menu that opens. "none" leaves it on the bar, for the mouse. */
type Entry = "first" | "last" | "none";

/** What is open, and how the focus moves between the bar and its menus. */
class MenubarController {
  readonly bar: ElementRef = { current: null };
  /** The id of the item in the bar whose menu is open. */
  readonly open = mutableStateOf<string | null>(null);
  entry: Entry = "none";
  private readonly typeAhead = new TypeAhead();

  /** Those in the bar itself, without the items of the menus. */
  private items(): HTMLElement[] {
    return [...(this.bar.current?.querySelectorAll<HTMLElement>("[data-k-bar-item]:not([disabled])") ?? [])];
  }

  show(id: string, entry: Entry): void {
    const isThere = this.open.value === id;
    this.entry = entry;
    this.open.value = id;
    if (entry === "none") return;
    flushSync();
    // The menu gives the focus to its first item when it opens, but the mouse may have opened it before.
    const menu = document.getElementById(id)?.parentElement?.querySelector<HTMLElement>("[role=menu]");
    if (menu && (isThere || entry === "last")) menuItems(menu).at(entry === "last" ? -1 : 0)?.focus();
  }
  close(id?: string): void {
    if (id === undefined || this.open.value === id) this.open.value = null;
  }

  readonly events = {
    keydown: (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const target = e.target as HTMLElement;
      if (target.closest("[role=menu]") ? this.leaveMenu(e) : this.onItemKey(target, e)) e.preventDefault();
    },
    focusin: (e: FocusEvent) => {
      const item = (e.target as HTMLElement).closest<HTMLElement>("[data-k-bar-item]");
      if (!item || this.open.value === null || this.open.value === item.id) return;
      // One menu is open, so the arrow keys and the mouse take it along to the next item.
      if (item.hasAttribute("aria-haspopup")) this.show(item.id, "none");
      else this.close();
    },
    focusout: (e: FocusEvent) => {
      const to = e.relatedTarget as Node | null;
      if (to && !this.bar.current?.contains(to)) this.close();
    },
    pointerover: (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || this.open.value === null) return;
      const item = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-k-bar-item]");
      if (item && !item.disabled && item.id !== this.open.value) item.focus({ preventScroll: true });
    },
    click: (e: MouseEvent) => {
      const item = (e.target as HTMLElement).closest("[role=menuitem]");
      // Something was chosen. One that can be on or off leaves the menu open, for another one.
      if (item?.closest("[role=menu]") && !item.hasAttribute("aria-haspopup")) this.close();
    },
  };

  /** Arrow keys that a menu has no use for lead to the next one in the bar. */
  private leaveMenu(e: KeyboardEvent): boolean {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return false;
    const items = this.items();
    const isForward = (e.key === "ArrowRight") !== (getComputedStyle(this.bar.current!).direction === "rtl");
    const next = items.at((items.findIndex((item) => item.id === this.open.value) + (isForward ? 1 : -1)) % items.length);
    next?.focus();
    if (next?.hasAttribute("aria-haspopup")) this.show(next.id, "first");
    return true;
  }
  private onItemKey(target: HTMLElement, e: KeyboardEvent): boolean {
    const items = this.items();
    const at = items.indexOf(target);
    if (at < 0) return false;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (target.hasAttribute("aria-haspopup")) this.show(target.id, e.key === "ArrowDown" ? "first" : "last");
      return true;
    }
    if (e.key === " " || [...e.key].length !== 1) return false;
    const to = this.typeAhead.find(e.key, items.map((item) => item.textContent!.trim()), at);
    items[to]?.focus();
    return to >= 0;
  }
}
const LocalMenubar = compositionLocalOf<MenubarController>(() => {
  throw new Error("BasicMenubarMenu and BasicMenubarItem have to be inside a BasicMenubar.");
});

export interface BasicMenubarProps extends WithModifier {
  /** What the menus are for, for screen readers, e.g. "Document". */
  label: string;
}
/**
 * A bar of menus as in a desktop program, without a look. It is one stop for Tab. The arrow keys move along the bar, and open and close the menus,
 * and once one is open, the mouse only has to pass over the next. Which one that is, the bar knows by itself:
 *
 *   BasicMenubar({ label: "Document" }, () => {
 *     BasicMenubarMenu({ label: "File" }, () => {
 *       BasicMenuItem({ onClick: save }, () => BasicText("Save"));
 *       BasicSubMenu({ label: "Share" }, () => BasicMenuItem({ onClick: copyLink }, () => BasicText("Copy link")));
 *     });
 *   });
 *
 * It is for the actions of a tool. The menu of a website is a <nav> with links.
 */
export const BasicMenubar = (p: BasicMenubarProps, content: Content): void => {
  const controller = remember(() => new MenubarController());
  Element("div", {
    ref: controller.bar, modifier: Modifier.css({ display: "flex" }).semantics({ role: "menubar", label: p.label }).then(focusGroup({ orientation: "horizontal" })).then(p.modifier),
    on: controller.events,
  }, () => CompositionLocalProvider([LocalMenubar.provides(controller)], content));
};

export interface BasicMenubarItemProps extends WithModifier {
  onClick: () => void;
  enabled?: boolean;
}
/** An item of the bar that does something at once, instead of opening a menu. */
export const BasicMenubarItem = (p: BasicMenubarItemProps, content: (state: MenuItemState) => void): void => {
  usePlainCss();
  const id = rememberId("menubar");
  const isEnabled = p.enabled !== false;
  Element("button", {
    modifier: plain.then(p.modifier), attrs: { type: "button", role: "menuitem", id, disabled: !isEnabled, "data-k-bar-item": "" }, on: { click: () => p.onClick() },
  }, () => content({ isEnabled }));
};

const menuBox = plain.css({ display: "grid", "align-content": "start" });

export interface BasicMenubarMenuProps extends WithModifier, PopupPlacement, PopupMotion {
  /** Text of the item in the bar, and the name of its menu. */
  label: string;
  /** Draws the item in the bar. Its text by default. */
  item?: (state: MenuItemState & { isExpanded: boolean }) => void;
  enabled?: boolean;
  /** For the menu. `modifier` is for the item in the bar. */
  menuModifier?: ModifierChain;
  /** In px. A longer menu scrolls. */
  maxHeight?: number;
}
/** One menu of a BasicMenubar. It holds the same items as a BasicMenu, and closes when one of them has been chosen. */
export const BasicMenubarMenu = (p: BasicMenubarMenuProps, content: Content): void => {
  usePlainCss();
  const controller = LocalMenubar.current;
  const id = rememberId("menubar");
  const isEnabled = p.enabled !== false;
  const isExpanded = controller.open.value === id;
  Element("div", { attrs: { role: "none" } }, () => {
    Element("button", {
      modifier: plain.then(p.modifier),
      attrs: { type: "button", role: "menuitem", id, disabled: !isEnabled, "aria-haspopup": "menu", "aria-expanded": String(isExpanded), "data-k-bar-item": "" },
      on: {
        click: (e) => {
          // A click without a pointer comes from Enter or Space.
          if (e.detail === 0) controller.show(id, "first");
          else if (controller.open.value === id) controller.close();
          else controller.show(id, "none");
        },
      },
    }, () => {
      if (p.item) p.item({ isEnabled, isExpanded });
      else Element("span", { text: p.label });
    });
    const presence = rememberPresence(isExpanded);
    if (!presence) return;
    MenuSurface({
      expanded: isExpanded, presence, onDismissRequest: () => controller.close(id), label: p.label, side: p.side, align: p.align, gap: p.gap, maxHeight: p.maxHeight,
      enter: p.enter, exit: p.exit, animationSpec: p.animationSpec, modifier: menuBox.then(p.menuModifier), takesFocus: () => controller.entry !== "none", focusable: true,
    }, content);
  });
};
