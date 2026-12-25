import { key, type Content } from "../../runtime/composer.ts";
import { NavigationBar, NavigationBarItem } from "../navigation/navigation-bar.ts";
import { PermanentNavigationDrawer } from "../navigation/navigation-drawer.ts";
import { NavigationDrawerItem, type NavigationItemProps } from "../navigation/navigation-item.ts";
import { NavigationRail, NavigationRailItem } from "../navigation/navigation-rail.ts";
import { Scaffold, type ScaffoldProps } from "./scaffold.ts";
import { visibleIn, type Breakpoint } from "./visible-in.ts";

export interface NavigationSuiteItem extends NavigationItemProps {
  /** Unique among the items. The default is href. */
  id?: string;
}
export interface NavigationSuiteScaffoldProps extends Omit<ScaffoldProps, "bottomBar" | "navigationRail" | "drawer"> {
  /** Name of the navigation, e.g. "Main menu". */
  navigationLabel: string;
  items: NavigationSuiteItem[];
  /** Below this width there is a bar at the bottom. */
  railFrom?: Breakpoint;
  /** Pass null to keep the rail on wide screens. */
  drawerFrom?: Breakpoint | null;
  railHeader?: Content;
  drawerHeader?: Content;
}

/**
 * A Scaffold with one set of main pages: a bar on phones, a rail on tablets, and a drawer on wide screens.
 * All three are in the HTML and CSS shows one, so the exported page is right before JavaScript runs.
 */
export const NavigationSuiteScaffold = (p: NavigationSuiteScaffoldProps, content: Content): void => {
  const { items, navigationLabel: label, railFrom = "md", drawerFrom = "xl", railHeader, drawerHeader, ...scaffold } = p;
  const each = (Item: (item: NavigationSuiteItem) => void) => {
    for (const item of items) key(item.id ?? item.href ?? item.label, () => Item(item));
  };
  Scaffold({
    ...scaffold,
    bottomBar: () => NavigationBar({ label, modifier: visibleIn({ until: railFrom }) }, () => each(NavigationBarItem)),
    navigationRail: () => NavigationRail({ label, header: railHeader, modifier: visibleIn({ from: railFrom, until: drawerFrom ?? undefined }) }, () => each(NavigationRailItem)),
    drawer: drawerFrom === null ? undefined : () =>
      PermanentNavigationDrawer({ label, modifier: visibleIn({ from: drawerFrom }) }, () => {
        drawerHeader?.();
        each(NavigationDrawerItem);
      }),
  }, content);
};
