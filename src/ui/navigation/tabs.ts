import { key } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberId } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import { pressReset } from "../content/pressable.ts";
import { Element, type WithModifier } from "../element.ts";
import { Row } from "../layout/flex.ts";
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
/** Left/right arrows, Home, and End move between tabs, following the WAI-ARIA pattern. For tabs that are pages, use NavigationTabs. */
export const Tabs = <Id extends string>(p: TabsProps<Id>, panel: (id: Id) => void): void => {
  const id = rememberId("tabs");
  const listRef = rememberElementRef();
  const shown = remember(() => ({ before: false }));
  const move = (e: KeyboardEvent) => {
    const usable = p.tabs.filter((t) => t.enabled !== false);
    const at = usable.findIndex((t) => t.id === p.selected);
    const last = usable.length - 1;
    const rtl = e.key.startsWith("Arrow") && getComputedStyle(listRef.current!).direction === "rtl";
    const [forward, back] = rtl ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
    const next = { [forward]: at === last ? 0 : at + 1, [back]: at <= 0 ? last : at - 1, Home: 0, End: last }[e.key];
    if (next === undefined || !usable[next]) return;
    e.preventDefault();
    p.onSelect(usable[next].id);
    listRef.current?.querySelectorAll<HTMLElement>("[role=tab]")[p.tabs.indexOf(usable[next])].focus();
  };
  Row({ modifier: tabRowLook.attr("role", "tablist").semantics(p.label).on("keydown", move).ref(listRef).then(p.modifier) }, () => {
    for (const tab of p.tabs) {
      const active = tab.id === p.selected;
      const { enabled = true } = tab;
      key(tab.id, () => Element("button", {
        modifier: pressReset().then(tabLook(active, enabled, p))
          .attrs({ "aria-label": tab.contentDescription ?? (p.hideLabels ? tab.label : undefined), title: p.hideLabels ? tab.label : undefined }),
        attrs: {
          type: "button", role: "tab", id: `${id}-tab-${tab.id}`, "aria-selected": String(active),
          "aria-controls": `${id}-panel`, tabindex: active ? 0 : -1, disabled: !enabled,
        },
        on: { click: () => p.onSelect(tab.id) },
      }, () => tabContent(tab, active, p)));
    }
  });
  Element("div", {
    modifier: Modifier.fillMaxWidth(),
    attrs: { role: "tabpanel", id: `${id}-panel`, "aria-labelledby": `${id}-tab-${p.selected}`, tabindex: 0 },
  }, () => key(p.selected, () => panel(p.selected)));
  DisposableEffect(p.selected, () => {
    revealTab(listRef.current, shown.before);
    shown.before = true;
  });
};
