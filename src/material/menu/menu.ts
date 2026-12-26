import { BasicMenu, BasicMenuList, type Content, type PopupAnchor, type WithModifier } from "../../framework.ts";
import { growFromAnchor, partsOf, type PopoverPlacement } from "../popover/grow-from-anchor.ts";
import { menuModifier, provideMenu, type MenuDefaults } from "./menu-look.ts";

export type { MenuDefaults } from "./menu-look.ts";
export interface MenuProps extends WithModifier, MenuDefaults {
  /** Whether it is there. The app keeps it, and changes it in `onDismissRequest` and in its items. */
  open: boolean;
  /** Escape, Tab, or a press outside. */
  onDismissRequest: () => void;
  /** Its name for screen readers. */
  contentDescription: string;
  /** An element, or a point `{ x, y }` in the window. Default: the element around it */
  anchor?: PopupAnchor;
  /** Where it goes when there is room, or else to the other side. Default: "bottom-start" */
  placement?: PopoverPlacement;
  /** In px. A longer menu scrolls. */
  maxHeight?: number;
}

/**
 * Things to do or to choose, above the page. Put it into a Box together with the button that opens it, and close it in the `onClick` of
 * its items:
 *
 *   Box({ modifier: Modifier.position("relative").width("fit-content") }, () => {
 *     IconButton({ contentDescription: "More", onClick: () => { open.value = true; }, modifier: Modifier.attr("aria-haspopup", "menu") }, () => SvgIcon(MORE));
 *     Menu({ open: open.value, onDismissRequest: close, contentDescription: "More" }, () => {
 *       MenuItem({ onClick: rename }, () => Typography("Rename"));
 *       MenuItem({ onClick: remove }, () => Typography("Delete"));
 *     });
 *   });
 *
 * Arrow keys and the first letters of an item move through it. The focus goes to the chosen item first, and back to the button after.
 */
export const Menu = (p: MenuProps, content: Content): void => {
  const { side, align } = partsOf(p.placement ?? "bottom-start");
  BasicMenu({
    expanded: p.open, onDismissRequest: p.onDismissRequest, label: p.contentDescription, anchor: p.anchor, maxHeight: p.maxHeight, side, align, gap: 0, ...growFromAnchor(align),
    modifier: menuModifier(p).overrideWith(p.modifier),
  }, () => provideMenu(p, content));
};

export interface MenuListProps extends WithModifier, MenuDefaults {
  /** What the items are for, for screen readers. */
  contentDescription: string;
}
/** A menu that is part of the page and always there, on paper. It holds the same items as a Menu, and is one stop for Tab. */
export const MenuList = (p: MenuListProps, content: Content): void => {
  BasicMenuList({ label: p.contentDescription, modifier: menuModifier({ ...p, elevation: p.elevation ?? 1 }).overrideWith(p.modifier) }, () => provideMenu(p, content));
};
