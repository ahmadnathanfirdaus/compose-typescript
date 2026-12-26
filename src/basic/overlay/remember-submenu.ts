import type { ElementRef } from "../../host/types.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf, type State } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { menuItems } from "./menu-keys.ts";
import { SubMenuPointer } from "./submenu-path.ts";

/** An item that opens another menu: what the item, the element around both, and the menu have to do. */
export interface SubMenu {
  expanded: State<boolean>;
  /** For the item. */
  item: ModifierChain;
  set: (open: boolean, usesKeyboard?: boolean) => void;
  takesFocus: () => boolean;
  /** For the element around the item and its menu, so moving to the menu is not leaving. */
  events: {
    pointerenter: (e: PointerEvent) => void;
    pointermove: (e: PointerEvent) => void;
    pointerleave: (e: PointerEvent) => void;
    focusout: (e: FocusEvent) => void;
  };
  /** Keys in the menu. */
  onMenuKey: (e: KeyboardEvent) => boolean;
}

export const rememberSubMenu = (enabled: boolean): SubMenu => {
  const state = remember(() => ({ enabled }));
  state.enabled = enabled;
  const { stop, ...submenu } = remember((): SubMenu & { stop: () => void } => {
    const item: ElementRef = { current: null };
    const expanded = mutableStateOf(false);
    const menu = () => item.current?.parentElement?.querySelector<HTMLElement>("[role=menu]");
    const pointer = new SubMenuPointer((open) => { expanded.value = open; }, () => (expanded.value ? menu() : null));
    const isRtl = () => getComputedStyle(item.current!).direction === "rtl";
    const set = (open: boolean, usesKeyboard = false) => {
      pointer.settle(usesKeyboard);
      // Already opened by the mouse: the first item still has to get the focus.
      if (open && usesKeyboard && expanded.value) menuItems(menu()!)[0]?.focus();
      expanded.value = open;
    };
    const onItemKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key !== (isRtl() ? "ArrowLeft" : "ArrowRight")) return;
      e.preventDefault();
      set(true, true);
    };
    return {
      expanded, set, item: Modifier.attach({
        name: "subMenuItem", key: item, value: null,
        setup: (el) => {
          item.current = el;
          el.addEventListener("keydown", onItemKey);
          return () => el.removeEventListener("keydown", onItemKey);
        },
      }),
      takesFocus: () => pointer.usesKeyboard, stop: () => pointer.stop(),
      events: {
        pointerenter: (e) => { if (state.enabled) pointer.enter(e); },
        pointermove: (e) => { if (state.enabled) pointer.move(e); },
        pointerleave: (e) => pointer.leave(e),
        focusout: (e) => {
          const to = e.relatedTarget as Node | null;
          if (to && !(e.currentTarget as HTMLElement).contains(to)) set(false);
        },
      },
      onMenuKey: (e) => {
        if (e.key !== (isRtl() ? "ArrowRight" : "ArrowLeft")) return false;
        set(false);
        return true;
      },
    };
  });
  DisposableEffect(stop, () => stop);
  return submenu;
};
