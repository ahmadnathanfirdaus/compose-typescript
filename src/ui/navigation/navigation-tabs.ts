import { key, DisposableEffect, remember, rememberElementRef, rememberIsCurrentPath, Row, scrollToOpenTab, type WithModifier } from "../../framework.ts";
import { Pressable } from "../content/pressable.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { tabContent, tabLook, trayLook, type TabContent, type TabsColors, type TabsLook } from "./tab-item.ts";

declare module "../look/customize.ts" {
  interface ComponentLooks { navigationTabs: Look<TabsColors, "tab"> }
}

export interface NavigationTab extends TabContent {
  href: string;
  /** Follows the address by default. */
  selected?: boolean;
  enabled?: boolean;
}
export interface NavigationTabsProps extends WithModifier, TabsLook {
  /** Name of this navigation, e.g. "Profile". */
  label: string;
  tabs: NavigationTab[];
}
/** Tabs that are links: they work without JavaScript, and each one has its own address. */
export const NavigationTabs = (props: NavigationTabsProps): void => {
  const p = { ...props, ...lookFor("navigationTabs", props) };
  const rowRef = rememberElementRef();
  const shown = remember(() => ({ before: false }));
  // "/a?tab=b" also matches the tab of "/a", so the most precise address wins.
  const byAddress = p.tabs.filter((t) => rememberIsCurrentPath(t.href, true)).sort((a, b) => b.href.length - a.href.length)[0];
  const current = p.tabs.find((t) => t.selected) ?? byAddress;
  Row({ as: "nav", modifier: trayLook(p, p.tabs.length).css({ "align-items": "stretch" }).semantics(p.label).ref(rowRef).overrideWith(p.modifier) }, () => {
    for (const tab of p.tabs) {
      const active = tab === current;
      const { href, enabled = true } = tab;
      key(href, () => Pressable({
        href, enabled, contentDescription: tab.contentDescription ?? (p.hideLabels ? tab.label : undefined),
        modifier: tabLook(active, p)
          .attrs({ "aria-current": active ? "true" : "false", "data-k-current": active ? "" : undefined, title: p.hideLabels ? tab.label : undefined }),
      }, () => tabContent(tab, active, p)));
    }
  });
  DisposableEffect(current?.href, () => {
    scrollToOpenTab(rowRef.current, { animated: shown.before });
    shown.before = true;
  });
};
