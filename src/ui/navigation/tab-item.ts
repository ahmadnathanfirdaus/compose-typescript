import { prefersReducedMotion, px, touchTarget, widgetCss, Modifier, Element, type Content, type ModifierChain, type Size } from "../../framework.ts";
import { BadgedBox } from "../content/badge.ts";
import { lookModifier, type Look } from "../look/customize.ts";
import { tray } from "../look/relief.ts";
import { Text } from "../text/text.ts";
import { Shapes, Sizes } from "../theme/theme.ts";
import { PlaceIcon, placeLook, type PlaceColors } from "./chosen-key.ts";
import { moreSideways } from "./more-sideways.ts";

export type TabsVariant = "primary" | "secondary";

export interface TabContent {
  label: string;
  icon?: Content;
  badge?: Content;
  /** Name for screen readers, for a badge with a meaning or an icon without a label. */
  contentDescription?: string;
}
/** `container` is the tray, and `selected` the key of the open tab. */
export type TabsColors = "container" | PlaceColors;
/** `shape` is for the tray, and what is in it is a little less round. `contentPadding` is inside of every tab. */
export interface TabsLook extends Look<TabsColors, "tab"> {
  /** "primary" gives the open tab the accent color. The default is "secondary". */
  variant?: TabsVariant;
  /** Tabs share the whole width. Otherwise they are as wide as their labels. They scroll when they do not fit. */
  fill?: boolean;
  iconPosition?: "start" | "top";
  /** Only icons. The label stays as a tooltip and for screen readers. */
  hideLabels?: boolean;
}

const useLabelCss = widgetCss("tab-label", [
  // Keeps the room of the bolder label, so the tabs next to it stay in place.
  "[data-k-tab-label]{display:inline-grid}[data-k-tab-label]::after{content:attr(data-k-tab-label);height:0;overflow:hidden;visibility:hidden;font-weight:650}",
]);

/** The room between the tray and the tabs in it. */
const PADDING = 3;
const inside = (shape: Size): string => (/^0(px)?$/.test(px(shape)) ? "0" : `max(0px, ${px(shape)} - ${PADDING}px)`);

/** The sunken tray. Call it while composing. */
export const trayLook = (p: TabsLook, count: number): ModifierChain => {
  useLabelCss();
  return tray(p.colors?.container, p.shape).css({ gap: "2px", "max-width": "100%", width: p.fill ? "100%" : "fit-content" }).then(moreSideways(count))
    .overrideWith(lookModifier({ textStyle: p.textStyle }));
};

/** Call it while composing. */
export const tabLook = (active: boolean, p: TabsLook): ModifierChain =>
  placeLook(active, { colors: p.colors, isAccent: p.variant === "primary", shape: p.shape === undefined ? Shapes.small : inside(p.shape) }).then(touchTarget())
    .css({ display: "flex", "align-items": "center", "justify-content": "center", "white-space": "nowrap", flex: p.fill ? "1 0 auto" : "0 0 auto" })
    // Together with the tray it is as high as a button.
    .heightIn({ min: `calc(${Sizes.row} - ${2 * PADDING}px)` }).padding({ horizontal: 14, ...(p.iconPosition === "top" ? { top: "0.6em", bottom: 6 } : { vertical: 2 }) })
    .overrideWith(lookModifier({ contentPadding: p.contentPadding })).overrideWith(p.parts?.tab);

export const tabContent = (tab: TabContent, active: boolean, { iconPosition = "start", hideLabels, variant, colors }: Pick<TabsLook, "iconPosition" | "hideLabels" | "variant" | "colors">): void => {
  const label = () => Text(tab.label, { fontWeight: active ? 650 : 500, modifier: Modifier.attr("data-k-tab-label", tab.label) });
  if (!tab.icon && !tab.badge) return label();
  const top = iconPosition === "top";
  const m = Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", gap: top ? "2px" : "8px", "flex-direction": top ? "column" : "row" });
  Element("span", { modifier: m }, () => {
    // Without a label next to the icon, the badge sits on the icon's corner, as in a navigation bar.
    const { icon: drawn, badge } = tab;
    const icon = drawn && (() => PlaceIcon(active, { ...colors, icon: variant === "primary" ? "inherit" : undefined }, drawn));
    const onIcon = icon && badge && (top || hideLabels);
    if (onIcon) BadgedBox({ badge }, icon);
    else icon?.();
    if (!hideLabels) label();
    if (!onIcon) badge?.();
  });
};

/** Scrolls only the row, sideways. scrollIntoView() would also move the page to the tabs. */
export const revealTab = (row: HTMLElement | null, animated: boolean): void => {
  const tab = row?.querySelector("[aria-selected=true],[data-k-current]");
  if (!row || !tab || row.scrollWidth <= row.clientWidth) return;
  const [outer, inner] = [row.getBoundingClientRect(), tab.getBoundingClientRect()];
  const left = inner.left + inner.width / 2 - (outer.left + outer.width / 2);
  row.scrollBy({ left, behavior: animated && !prefersReducedMotion() ? "smooth" : "instant" });
};
