import { BasicTab, BasicTabList, BasicTabPanel, BasicTabs } from "../../basic/choice/tabs.ts";
import { key } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberId } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import type { WithModifier } from "../element.ts";
import { revealTab, tabContent, tabLook, tabRowLook, type TabContent, type TabsLook } from "./tab-item.ts";

export type { TabContent, TabsLook, TabsVariant } from "./tab-item.ts";

export interface TabItem<Id extends string> extends TabContent {
  id: Id;
  enabled?: boolean;
}
export interface TabsProps<Id extends string> extends WithModifier, TabsLook {
  label: string;
  tabs: TabItem<Id>[];
  selected: Id;
  onSelect: (id: Id) => void;
}
const ROW = Modifier.css({ display: "flex", "flex-direction": "row", "align-items": "flex-start" });

/** Left/right arrows, Home, and End move between tabs, following the WAI-ARIA pattern. For tabs that are pages, use NavigationTabs. */
export const Tabs = <Id extends string>(p: TabsProps<Id>, panel: (id: Id) => void): void => {
  const id = rememberId("tabs");
  const listRef = rememberElementRef();
  const shown = remember(() => ({ before: false }));
  BasicTabs({ id, selected: p.selected, onSelect: p.onSelect }, () => {
    BasicTabList({ label: p.label, modifier: ROW.then(tabRowLook).ref(listRef).then(p.modifier) }, () => {
      for (const tab of p.tabs) {
        const { enabled = true } = tab;
        const title = p.hideLabels ? tab.label : undefined;
        key(tab.id, () => BasicTab({
          id: tab.id, enabled, contentDescription: tab.contentDescription ?? title,
          modifier: tabLook(tab.id === p.selected, enabled, p).attrs({ title, "aria-controls": `${id}-panel` }),
        }, ({ isSelected }) => tabContent(tab, isSelected, p)));
      }
    });
    // One element for every panel, so its id does not change.
    BasicTabPanel({ modifier: Modifier.fillMaxWidth().id(`${id}-panel`) }, panel);
  });
  DisposableEffect(p.selected, () => {
    revealTab(listRef.current, shown.before);
    shown.before = true;
  });
};
