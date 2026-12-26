import { CompositionLocalProvider, type Content, type ModifierChain } from "../../framework.ts";
import { LocalList } from "../list/local-list.ts";
import { lookFor, lookModifier, provideLooks, type Look } from "../look/customize.ts";
import { paperModifier } from "../paper/paper.ts";
import type { Elevation } from "../theme/shadows.ts";
import { variantModifier } from "../typography/typography.ts";

/** Its submenus look the same. `contentPadding` is the room above and below the items. */
export interface MenuDefaults extends Look<"container" | "content" | "border"> {
  /** Lower items with smaller text. */
  dense?: boolean;
  /** How far it is above the page, 0 to 24. Default: 8 */
  elevation?: Elevation;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { menu: MenuDefaults }
}

/** Internal: the paper of a menu or a submenu, as the menus around it say. */
export const menuModifier = (own: MenuDefaults = {}): ModifierChain => {
  const p = { ...own, ...lookFor("menu", own) };
  return paperModifier({ elevation: p.elevation ?? 8, colors: p.colors }).then(variantModifier("body1"))
    .css({ "min-width": "16px", "max-width": "calc(100vw - 32px)" }).padding({ vertical: 8 }).overrideWith(lookModifier(p));
};

/** Internal: around the items. Tells the parts of a list how high they are, and submenus what they look like. */
export const provideMenu = (own: MenuDefaults, content: Content, isSubMenu = false): void => {
  const { shape, textStyle, contentPadding, colors, elevation } = own;
  // What is around the menu may be a dense list, which has nothing to do with it.
  const { dense = isSubMenu && LocalList.current.dense } = { ...own, ...lookFor("menu", own) };
  CompositionLocalProvider([LocalList.provides({ dense, alignItems: "center", holdsItems: false, hasAction: false })], () => {
    provideLooks({ menu: { shape, textStyle, contentPadding, colors, elevation } }, content);
  });
};
