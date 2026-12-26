import { key, type Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { remember, rememberId } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { pressReset } from "./press-reset.ts";

interface TabsScope {
  id: string;
  selected: string;
  onSelect: (id: any) => void;
  isAutomatic: boolean;
  isVertical: boolean;
  hasPanels: boolean;
  /** Tabs that were open at some point. */
  visited: ReadonlySet<string>;
}
const LocalTabs = compositionLocalOf<TabsScope>(() => {
  throw new Error("BasicTabList, BasicTab, and BasicTabPanel have to be inside BasicTabs.");
});

export interface BasicTabsProps<Id extends string> {
  selected: Id;
  onSelect: (id: Id) => void;
  /**
   * "automatic" opens a tab as soon as the arrow keys reach it. "manual" waits for Enter or Space, for panels that take
   * a while to load.
   */
  activation?: "automatic" | "manual";
  /** Which arrow keys move between the tabs. */
  orientation?: "horizontal" | "vertical";
  /** false when there is no BasicTabPanel, because the tabs change something else. Screen readers would look for it. */
  hasPanels?: boolean;
  /** Start of the ids that link tabs and panels. Made up when left out. */
  id?: string;
}
/**
 * Ties tabs to their panels. It puts nothing on the page itself, so the list and the panels can be anywhere inside:
 *
 *   BasicTabs({ selected, onSelect }, () => {
 *     BasicTabList({ label: "Plans" }, () => { for (const p of plans) key(p.id, () => BasicTab({ id: p.id }, () => BasicText(p.name))); });
 *     BasicTabPanel({}, (id) => Plan(id));
 *   });
 *
 * For tabs that are pages of their own, use links.
 */
export const BasicTabs = <Id extends string>(p: BasicTabsProps<Id>, content: Content): void => {
  const { selected, onSelect } = p;
  const id = p.id ?? rememberId("tabs");
  const visited = remember(() => new Set<string>());
  visited.add(selected);
  CompositionLocalProvider([LocalTabs.provides({
    id, selected, onSelect, visited, isAutomatic: p.activation !== "manual", isVertical: p.orientation === "vertical", hasPanels: p.hasPanels !== false,
  })], content);
};

/** Where a key leads, among the tabs that can be used. */
const nextTab = (list: HTMLElement, e: KeyboardEvent, isVertical: boolean): HTMLElement | undefined => {
  if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return undefined;
  const tabs = [...list.querySelectorAll<HTMLElement>("[role=tab]:not(:disabled)")].filter((x) => x.closest("[role=tablist]") === list);
  const from = tabs.indexOf((e.target as HTMLElement).closest<HTMLElement>("[role=tab]")!);
  if (from < 0) return undefined;
  const isTurned = !isVertical && getComputedStyle(list).direction === "rtl";
  const [forward, back] = isVertical ? ["ArrowDown", "ArrowUp"] : isTurned ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
  if (e.key === "Home") return tabs[0];
  if (e.key === "End") return tabs.at(-1);
  if (e.key === forward) return tabs[(from + 1) % tabs.length];
  return e.key === back ? tabs.at(from - 1) : undefined;
};

export interface BasicTabListProps extends WithModifier {
  /** What the tabs are together, for screen readers. */
  label: string;
}
/** The row of BasicTab()s. Arrow keys, Home, and End move, and Tab goes on to the panel. */
export const BasicTabList = (p: BasicTabListProps, content: Content): void => {
  const { isAutomatic, isVertical } = LocalTabs.current;
  const move = (e: KeyboardEvent) => {
    const next = nextTab(e.currentTarget as HTMLElement, e, isVertical);
    if (!next) return;
    e.preventDefault();
    next.focus();
    if (isAutomatic) next.click();
  };
  Element("div", {
    modifier: Modifier.attrs({ role: "tablist", "aria-label": p.label, "aria-orientation": isVertical ? "vertical" : undefined })
      .on("keydown", move).then(p.modifier),
  }, content);
};

export interface TabState {
  isSelected: boolean;
  isEnabled: boolean;
}
export interface BasicTabProps extends WithModifier {
  id: string;
  enabled?: boolean;
  /** Name for screen readers, for an icon without text. */
  contentDescription?: string;
}
/** One tab, without a look. */
export const BasicTab = (p: BasicTabProps, content: (state: TabState) => void): void => {
  const { id, selected, onSelect, hasPanels } = LocalTabs.current;
  const { enabled = true } = p;
  const isSelected = p.id === selected;
  Element("button", {
    modifier: pressReset().attrs({
      type: "button", role: "tab", id: `${id}-tab-${p.id}`, "aria-selected": String(isSelected), "aria-label": p.contentDescription,
      "aria-controls": isSelected && hasPanels ? `${id}-panel-${p.id}` : undefined, tabindex: isSelected ? 0 : -1,
    }).then(p.modifier),
    attrs: { disabled: !enabled },
    on: { click: () => onSelect(p.id) },
  }, () => content({ isSelected, isEnabled: enabled }));
};

export interface BasicTabPanelProps extends WithModifier {
  /** The tab this panel belongs to. Without it, the panel belongs to whichever tab is open. */
  id?: string;
  /**
   * What happens while another tab is open. "never" takes the content off the page, and "visited" hides it once it has
   * been seen, so texts, scrolling, and videos are still there on the way back. "always" also makes it before that.
   */
  keep?: "never" | "visited" | "always";
}
/** The content of a tab. It is only made when it is needed. */
export const BasicTabPanel = (p: BasicTabPanelProps, content: (id: any) => void): void => {
  const { id, selected, visited } = LocalTabs.current;
  const { id: tab = selected, keep = "never" } = p;
  const isOpen = tab === selected;
  if (!isOpen && (keep === "never" || (keep === "visited" && !visited.has(tab)))) return;
  Element("div", {
    modifier: Modifier.attrs({ role: "tabpanel", id: `${id}-panel-${tab}`, "aria-labelledby": `${id}-tab-${tab}`, tabindex: 0 }).then(p.modifier),
    attrs: { hidden: !isOpen },
  }, () => key(tab, () => content(tab)));
};
