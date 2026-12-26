import {
  BasicTab, BasicTabList, BasicTabPanel, BasicTabs, key, DisposableEffect, remember, rememberElementRef, rememberId, scrollToOpenTab, Modifier,
  type WithModifier,
} from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { tabContent, tabLook, trayLook, type TabContent, type TabsColors, type TabsLook } from "./tab-item.ts";

export type { TabContent, TabsColors, TabsLook, TabsVariant } from "./tab-item.ts";

type Parts = "tab" | "panel";
declare module "../look/customize.ts" {
  interface ComponentLooks { tabs: Look<TabsColors, Parts> }
}

export interface TabItem<Id extends string> extends TabContent {
  id: Id;
  enabled?: boolean;
}
export interface TabsProps<Id extends string> extends WithModifier, Omit<TabsLook, "parts">, Look<TabsColors, Parts> {
  label: string;
  tabs: TabItem<Id>[];
  selected: Id;
  onSelect: (id: Id) => void;
}
const ROW = Modifier.css({ display: "flex", "flex-direction": "row", "align-items": "stretch" });

/** Left/right arrows, Home, and End move between tabs, following the WAI-ARIA pattern. For tabs that are pages, use NavigationTabs. */
export const Tabs = <Id extends string>(props: TabsProps<Id>, panel: (id: Id) => void): void => {
  const p = { ...props, ...lookFor("tabs", props) };
  const id = rememberId("tabs");
  const listRef = rememberElementRef();
  const shown = remember(() => ({ before: false }));
  BasicTabs({ id, selected: p.selected, onSelect: p.onSelect }, () => {
    BasicTabList({ label: p.label, modifier: ROW.then(trayLook(p, p.tabs.length)).ref(listRef).overrideWith(p.modifier) }, () => {
      for (const tab of p.tabs) {
        const { enabled = true } = tab;
        const title = p.hideLabels ? tab.label : undefined;
        key(tab.id, () => BasicTab({
          id: tab.id, enabled, contentDescription: tab.contentDescription ?? title,
          modifier: tabLook(tab.id === p.selected, p).attrs({ title, "aria-controls": `${id}-panel` }),
        }, ({ isSelected }) => tabContent(tab, isSelected, p)));
      }
    });
    // One element for every panel, so its id does not change.
    BasicTabPanel({ modifier: Modifier.fillMaxWidth().id(`${id}-panel`).overrideWith(p.parts?.panel) }, panel);
  });
  DisposableEffect(p.selected, () => {
    scrollToOpenTab(listRef.current, { animated: shown.before });
    shown.before = true;
  });
};
