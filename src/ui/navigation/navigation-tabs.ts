import { key } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef } from "../../runtime/remember.ts";
import { LocalRouter } from "../../router/router.ts";
import { Modifier } from "../../style/modifier.ts";
import { Pressable } from "../content/pressable.ts";
import type { WithModifier } from "../element.ts";
import { Row } from "../layout/flex.ts";
import { isCurrentHref } from "./current-path.ts";
import { revealTab, tabContent, tabLook, tabRowLook, type TabContent, type TabsLook } from "./tab-item.ts";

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
export const NavigationTabs = (p: NavigationTabsProps): void => {
  const router = LocalRouter.current;
  const rowRef = rememberElementRef();
  const shown = remember(() => ({ before: false }));
  // "/a?tab=b" also matches the tab of "/a", so the most precise address wins.
  const byAddress = p.tabs.filter((t) => isCurrentHref(router, t.href, true)).sort((a, b) => b.href.length - a.href.length)[0];
  const current = p.tabs.find((t) => t.selected) ?? byAddress;
  Row({ as: "nav", modifier: tabRowLook.semantics(p.label).ref(rowRef).then(p.modifier) }, () => {
    for (const tab of p.tabs) {
      const active = tab === current;
      const { href, enabled = true } = tab;
      key(href, () => Pressable({
        href, enabled, contentDescription: tab.contentDescription ?? (p.hideLabels ? tab.label : undefined),
        modifier: Modifier.css({ display: "flex", "align-items": "center" }).then(tabLook(active, enabled, p))
          .attrs({ "aria-current": active ? "true" : "false", "data-k-current": active ? "" : undefined, title: p.hideLabels ? tab.label : undefined }),
      }, () => tabContent(tab, active, p)));
    }
  });
  DisposableEffect(current?.href, () => {
    revealTab(rowRef.current, shown.before);
    shown.before = true;
  });
};
