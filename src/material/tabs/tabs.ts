import {
  BasicTabList, BasicTabPanel, BasicTabs, CompositionLocalProvider, DisposableEffect, Element, Modifier, mutableStateOf, onScrollEnds, remember, rememberElementRef, rememberId, scrollTabs, scrollToOpenTab,
  type Content, type ModifierChain, type ScrollEnds, type WithModifier,
} from "../../framework.ts";
import { CHEVRON_LEFT, CHEVRON_RIGHT } from "../icon/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { useArrowCss } from "../pagination/pagination-item.ts";
import { ripple } from "../press/ripple.ts";
import type { ColorName } from "../theme/color-roles.ts";
import { denseHeight, spacing } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";
import { LocalTabContext, LocalTabsScope } from "./local-tabs.ts";
import { holdsIndicator } from "./moving-indicator.ts";

/** `selected` is the color of the open tab, `indicator` that of the line below it, and `content` that of the others. */
export interface TabsDefaults extends Look<"container" | "content" | "selected" | "indicator" | "border", "scroller" | "list" | "indicator" | "scrollButtons"> {
  /** "fullWidth" shares the width among the tabs, for phones, and "scrollable" is for more tabs than there is room for. Default: "standard" */
  variant?: "standard" | "fullWidth" | "scrollable";
  /** Default: "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** In the middle, for wide screens. Not for scrollable ones. */
  centered?: boolean;
  /** Of the open tab. "inherit" takes the color of what is around it, such as an AppBar. Default: "primary" */
  textColor?: "primary" | "secondary" | "inherit";
  /** Default: "primary" */
  indicatorColor?: ColorName;
  /** Arrows at both ends of scrollable tabs: where there is more, always, or never. Default: "auto" */
  scrollButtons?: "auto" | boolean;
  /** Shows them on phones too, where people push the tabs with a finger. */
  allowScrollButtonsMobile?: boolean;
  /** Opens a tab as soon as the arrow keys reach it. Otherwise it waits for Enter or Space. */
  selectionFollowsFocus?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { tabs: TabsDefaults }
}
export interface TabsProps extends WithModifier, TabsDefaults {
  /** What the tabs are together, for screen readers. */
  contentDescription: string;
  /**
   * "nav" for tabs that are links to pages. They work before the script is there, and the one of the address is open.
   * Default: "div"
   */
  as?: "div" | "nav";
  /** The `value` of the open Tab. Inside of a TabContext, and for links, it can be left out. */
  value?: string;
  /** Runs with the `value` of the Tab that was chosen. */
  onValueChange?: (value: string) => void;
}

const NOTHING: ScrollEnds = { start: false, end: false };

/** For the mouse. The keyboard goes through the tabs themselves, and they scroll along. */
const ScrollButton = (end: "start" | "end", p: TabsDefaults, isOn: boolean, scroll: () => void): void => {
  const isVertical = p.orientation === "vertical";
  useArrowCss();
  let m = Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", position: "relative", "flex-shrink": "0", cursor: isOn ? "pointer" : "default", opacity: isOn ? "0.8" : "0", "user-select": "none", "-webkit-user-select": "none" })
    .css(isVertical ? { width: "100%", height: "40px" } : { width: "40px" });
  if (!p.allowScrollButtonsMobile) m = m.css({ display: "none" }).sm((at) => at.css({ display: "inline-flex" }));
  if (isOn) m = m.on("click", scroll).then(ripple());
  const icon = Modifier.css({ display: "inline-flex", ...(isVertical && { rotate: "90deg" }) }).attr("data-m-page-arrow", "");
  Element("div", { modifier: m.overrideWith(p.parts?.scrollButtons), attrs: { "aria-hidden": "true" } }, () => {
    Element("span", { modifier: icon }, () => SvgIcon(end === "start" ? CHEVRON_LEFT : CHEVRON_RIGHT, { fontSize: "small" }));
  });
};

/**
 * A row of Tabs with a line below the open one. Together with their panels:
 *
 *   TabContext({ value: tab.value, onValueChange: (next) => { tab.value = next; } }, () => {
 *     Tabs({ contentDescription: "Account" }, () => {
 *       Tab({ value: "profile", label: "Profile" });
 *       Tab({ value: "security", label: "Security" });
 *     });
 *     TabPanel({ value: "profile" }, () => Profile());
 *     TabPanel({ value: "security" }, () => Security());
 *   });
 *
 * As links to pages, where the address says which one is open:
 *
 *   Tabs({ as: "nav", contentDescription: "Profile" }, () => { Tab({ label: "Posts", href: "/ana" }); Tab({ label: "Photos", href: "/ana/photos" }); });
 *
 * When addresses only differ in what comes after the "?", say which one is open with `value`. Arrow keys, Home, and End move through tabs
 * with panels, and Tab goes on to the panel.
 */
export const Tabs = (props: TabsProps, content: Content): void => {
  const p = { ...props, ...lookFor("tabs", props) };
  const context = LocalTabContext.current;
  const {
    as = "div", variant = "standard", orientation = "horizontal", scrollButtons = "auto", centered, colors = {}, parts = {}, contentDescription: label, value = context?.value, onValueChange = context?.onValueChange,
  } = p;
  const isVertical = orientation === "vertical";
  const scrolls = variant === "scrollable";
  const scroller = rememberElementRef();
  const ends = remember(() => mutableStateOf(NOTHING));
  const shown = remember(() => ({ before: false }));
  const ownId = rememberId("tabs");
  // One frame later: the arrows change the width that has just been measured.
  const showEnds = remember(() => {
    let frame = 0;
    return (next: ScrollEnds) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { ends.value = next; });
    };
  });

  const flow: ModifierChain = holdsIndicator.css({ display: "flex", ...(isVertical && { "flex-direction": "column" }), ...(centered && !scrolls && { "justify-content": "center" }) }).overrideWith(parts.list);
  let area = Modifier.css({ position: "relative", display: "inline-block", flex: "1 1 auto", "white-space": "nowrap", "min-width": "0" }).ref(scroller);
  if (!scrolls) area = area.css({ "overflow-x": "hidden", width: "100%" });
  else area = area.css({ [isVertical ? "overflow-y" : "overflow-x"]: "auto", [isVertical ? "overflow-x" : "overflow-y"]: "hidden", "scrollbar-width": "none" }).then(onScrollEnds(showEnds, { orientation }));

  const { container, content: text = container && contrastTextOn(container), border, selected, indicator } = colors;
  let m = Modifier.css({ display: "flex", overflow: "hidden", "min-height": denseHeight(48, 2), ...(isVertical && { "flex-direction": "column" }) });
  if (container) m = m.css({ "background-color": container });
  if (border) m = m.css({ [isVertical ? "border-inline-end" : "border-bottom"]: `1px solid ${border}` });

  const scope = {
    isNavigation: as === "nav", isVertical, isFullWidth: variant === "fullWidth", value, textColor: p.textColor ?? "primary", indicatorColor: p.indicatorColor ?? "primary", colors: { content: text, selected: selected ?? (container && text), indicator: indicator ?? selected },
    indicator: parts.indicator,
  } as const;
  const tabs = () => CompositionLocalProvider([LocalTabsScope.provides(scope)], content);
  const list = () => {
    if (as === "nav") return Element("div", { modifier: flow }, tabs);
    BasicTabs({ id: context?.id ?? ownId, selected: value ?? "", onSelect: (next) => onValueChange?.(next), activation: p.selectionFollowsFocus ? "automatic" : "manual", orientation, hasPanels: context !== undefined }, () => {
      BasicTabList({ label, modifier: flow }, tabs);
    });
  };

  Element(as, { modifier: (as === "nav" ? m.semantics(label) : m).overrideWith(lookModifier(p)).overrideWith(p.modifier) }, () => {
    const { start, end } = ends.value;
    const hasButtons = scrolls && (scrollButtons === true || (scrollButtons === "auto" && (start || end)));
    if (hasButtons) ScrollButton("start", p, start, () => scrollTabs(scroller.current, "start", { orientation }));
    Element("div", { modifier: area.overrideWith(parts.scroller) }, list);
    if (hasButtons) ScrollButton("end", p, end, () => scrollTabs(scroller.current, "end", { orientation }));
  });
  DisposableEffect(value, scrolls, () => {
    if (scrolls) scrollToOpenTab(scroller.current, { animated: shown.before, align: "nearest", orientation });
    shown.before = true;
  });
};

export interface TabContextProps {
  /** The `value` of the open Tab. */
  value: string;
  /** Runs with the `value` of the Tab that was chosen. */
  onValueChange: (value: string) => void;
}
/** Ties Tabs to their TabPanels, wherever they are inside. It puts nothing on the page itself. */
export const TabContext = ({ value, onValueChange }: TabContextProps, content: Content): void => {
  const id = rememberId("tabs");
  CompositionLocalProvider([LocalTabContext.provides({ id, value, onValueChange })], content);
};

/** `contentPadding` is 24px by default. */
export interface TabPanelDefaults extends Look<"container" | "content"> {}
declare module "../look/customize.ts" {
  interface MaterialComponents { tabPanel: TabPanelDefaults }
}
export interface TabPanelProps extends WithModifier, TabPanelDefaults {
  /** The `value` of the Tab that it belongs to. */
  value: string;
  /** What happens while another tab is open. "never" takes the content off the page, "visited" hides it once it has been seen, and "always" also makes it before that. Default: "never" */
  keep?: "never" | "visited" | "always";
}
/** What a Tab shows. It has to be inside of the TabContext around the Tabs. */
export const TabPanel = (props: TabPanelProps, content: Content): void => {
  const p = { ...props, ...lookFor("tabPanel", props) };
  const context = LocalTabContext.current;
  if (!context) throw new Error("TabPanel has to be inside a TabContext.");
  const { container, content: text = container && contrastTextOn(container) } = p.colors ?? {};
  let m = Modifier.padding(spacing(3));
  if (container) m = m.css({ "background-color": container });
  if (text) m = m.color(text);
  BasicTabs({ id: context.id, selected: context.value, onSelect: context.onValueChange }, () => {
    BasicTabPanel({ id: p.value, keep: p.keep, modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, content);
  });
};
