import type { Content } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { FIRST, menuItems, MenuKeys } from "./menu-keys.ts";

export interface BasicMenuListProps extends WithModifier {
  /** What the items are for, for screen readers. */
  label: string;
}

/** Only one item is a stop for Tab: the one with the focus, or the last one that had it, or the chosen one. */
const start = (menu: HTMLElement): (() => void) => {
  const keys = new MenuKeys();
  let stop: HTMLElement | undefined;
  const sync = () => {
    const items = menuItems(menu);
    const chosen = items.find((item) => item.hasAttribute(FIRST) || item.getAttribute("aria-checked") === "true");
    stop = items.find((item) => item === document.activeElement) ?? items.find((item) => item === stop) ?? chosen ?? items[0];
    for (const item of items) {
      const wanted = item === stop ? "0" : "-1";
      if (item.getAttribute("tabindex") !== wanted) item.setAttribute("tabindex", wanted);
    }
  };
  const onKeyDown = (e: KeyboardEvent) => {
    // Keys of a submenu pass through here too.
    if (e.defaultPrevented || (e.target as HTMLElement).closest("[role=menu]") !== menu) return;
    if (keys.handle(menu, e)) e.preventDefault();
  };
  const observer = new MutationObserver(sync);
  observer.observe(menu, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "aria-checked", FIRST] });
  menu.addEventListener("focusin", sync);
  menu.addEventListener("keydown", onKeyDown);
  sync();
  return () => {
    observer.disconnect();
    menu.removeEventListener("focusin", sync);
    menu.removeEventListener("keydown", onKeyDown);
  };
};

/**
 * A menu that is always there, as part of the page and without a look: `BasicMenuList({ label: "Edit" }, () => BasicMenuItem(...))`. It
 * holds the same items as a BasicMenu and has the same keys, and it is one stop for Tab.
 */
export const BasicMenuList = (p: BasicMenuListProps, content: Content): void => {
  Element("div", {
    modifier: Modifier.css({ display: "grid", "align-content": "start" }).attach({ name: "menuList", value: null, setup: start }).then(p.modifier),
    attrs: { role: "menu", "aria-label": p.label },
  }, content);
};
