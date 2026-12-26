import { BasicContextMenu, Modifier, widgetCss, type BasicContextMenuProps, type Content, type ContextMenuContent, type ContextMenuOptions, type ModifierChain } from "../../framework.ts";
import { provideLooks } from "../look/customize.ts";
import { HorizontalDivider } from "../content/divider.ts";
import { Colors } from "../theme/theme.ts";
import { menuLook, type DropdownMenuLook } from "./dropdown-menu.ts";
import { floatingMotion } from "./popup-surface.ts";

/** Looks like a DropdownMenu, also when a theme changes that one. `modifier` is for the area, and `menuModifier` for the menu. */
export type ContextMenuAreaProps<T> = ContextMenuOptions & DropdownMenuLook & { menuModifier?: ModifierChain } & ContextMenuContent<T>;

const useOpenCss = widgetCss("context-open", [`[data-k-context-open]{outline:2px solid ${Colors.controlOutline};outline-offset:-2px}`]);
const separator = () => HorizontalDivider({ modifier: Modifier.margin({ vertical: 6 }) });

/**
 * An area with a menu for the right mouse button, a long press, the menu key, Shift+F10, and Ctrl+click on a Mac. Fill the menu with
 * DropdownMenuItem and its relatives. One area can serve a whole list or table, because the menu gets the row that was pressed:
 *
 *   ContextMenuArea<Message>({
 *     label: "Message", onlyItems: true, menu: ({ item }) => DropdownMenuItem({ onClick: () => reply(item) }, () => Text("Reply")),
 *   }, () => { for (const m of messages) key(m.id, () => MessageRow({ message: m, modifier: contextMenuItem(m) })); });
 *
 * Nobody sees that there is a menu, so offer the same actions in another place too, such as a button in the row.
 */
export const ContextMenuArea = <T>(p: ContextMenuAreaProps<T>, content: Content): void => {
  useOpenCss();
  const { shape, textStyle, contentPadding, colors, menu, menuModifier, ...rest } = p;
  const own = shape !== undefined || textStyle || contentPadding !== undefined || colors;
  BasicContextMenu<T>({
    ...rest, ...floatingMotion, separator, menuModifier: menuLook(p).overrideWith(menuModifier),
    // Submenus look like the menu that they belong to.
    menu: own ? (target: never) => provideLooks({ dropdownMenu: { shape, textStyle, contentPadding, colors } }, () => (menu as (target: never) => void)(target)) : menu,
  } as BasicContextMenuProps<T>, content);
};
