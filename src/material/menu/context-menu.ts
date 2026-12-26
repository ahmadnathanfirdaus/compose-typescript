import { BasicContextMenu, widgetCss, type BasicContextMenuProps, type Content, type ContextMenuContent, type ContextMenuOptions, type ModifierChain } from "../../framework.ts";
import { Divider } from "../divider/divider.ts";
import { growFromAnchor } from "../popover/grow-from-anchor.ts";
import { Colors } from "../theme/theme.ts";
import { menuModifier, provideMenu, type MenuDefaults } from "./menu-look.ts";

/** It looks like a Menu, also when a theme changes that one. `modifier` is for the area, and `menuModifier` for the menu. */
export type ContextMenuProps<T> = Omit<ContextMenuOptions, "label"> & MenuDefaults & {
  /** Name of the menu for screen readers. */
  contentDescription: string;
  /** For the menu. */
  menuModifier?: ModifierChain;
} & ContextMenuContent<T>;

const useOpenCss = widgetCss("material-context-menu", [`[data-k-context-open]{background-color:${Colors.actionSelected}}`]);

/**
 * An area with a menu for the right mouse button, a long press, the menu key, Shift+F10, and Ctrl+click on a Mac. One area can serve a
 * whole list, because the menu gets what was pressed:
 *
 *   ContextMenu<Message>({
 *     contentDescription: "Message", onlyItems: true, menu: ({ item }) => MenuItem({ onClick: () => reply(item) }, () => Typography("Reply")),
 *   }, () => { for (const m of messages) key(m.id, () => MessageRow({ message: m, modifier: contextMenuItem(m) })); });
 *
 * It closes when something was chosen. Nobody sees that there is a menu, so offer the same in another place too.
 */
export const ContextMenu = <T>(p: ContextMenuProps<T>, content: Content): void => {
  useOpenCss();
  const { contentDescription, menu, menuModifier: own, modifier, shape, textStyle, contentPadding, colors, dense, elevation, ...rest } = p;
  const look: MenuDefaults = { shape, textStyle, contentPadding, colors, dense, elevation };
  BasicContextMenu<T>({
    ...rest, label: contentDescription, ...growFromAnchor("start"), separator: () => Divider(), menuModifier: menuModifier(look).overrideWith(own), modifier,
    menu: (target: never) => provideMenu(look, () => (menu as (target: never) => void)(target)),
  } as BasicContextMenuProps<T>, content);
};
