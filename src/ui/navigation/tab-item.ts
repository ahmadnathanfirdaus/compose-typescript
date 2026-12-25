import type { Content } from "../../runtime/composer.ts";
import { prefersReducedMotion } from "../../animation/reduced-motion.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { Element } from "../element.ts";
import { BadgedBox } from "../content/badge.ts";
import { Text } from "../text/text.ts";

export type TabsVariant = "primary" | "secondary";

export interface TabContent {
  label: string;
  icon?: Content;
  badge?: Content;
  /** Name for screen readers, for a badge with a meaning or an icon without a label. */
  contentDescription?: string;
}
export interface TabsLook {
  /** "primary" has a short line below the label in the primary color. The default is "secondary". */
  variant?: TabsVariant;
  /** Tabs share the whole width. Otherwise they start at the side and scroll when they do not fit. */
  fill?: boolean;
  iconPosition?: "start" | "top";
  /** Only icons. The label stays as a tooltip and for screen readers. */
  hideLabels?: boolean;
}

export const tabRowLook = Modifier.fillMaxWidth().css({ "border-bottom": `1px solid ${Colors.outline}` }).horizontalScroll();

const line = (color: string, height = 2) => ({ "border-bottom": `${height}px solid ${color}` });

export const tabLook = (active: boolean, enabled: boolean, { variant = "secondary", fill }: TabsLook): ModifierChain => {
  const primary = variant === "primary";
  const m = Modifier
    .css({ cursor: enabled ? "pointer" : "not-allowed", "white-space": "nowrap" })
    .padding({ horizontal: 16, vertical: primary ? 0 : 12 })
    .color(!active ? Colors.muted : primary ? Colors.primary : Colors.onSurface)
    .focus((x) => x.css({ "outline-offset": "-2px" }))
    .css(primary ? {} : line(active ? Colors.primary : "transparent"));
  const sized = fill ? m.css({ flex: "1 0 auto", "justify-content": "center" }) : m.css({ "flex-shrink": "0" });
  return enabled ? sized.hover((x) => x.color(primary && active ? Colors.primary : Colors.onSurface)).active((x) => x.alpha(0.7)) : sized.alpha(0.5);
};

export const tabContent = (tab: TabContent, active: boolean, { variant, iconPosition = "start", hideLabels }: TabsLook): void => {
  const label = () => Text(tab.label, { fontWeight: active ? 600 : 500 });
  if (variant !== "primary" && !tab.icon && !tab.badge) return label();
  const top = iconPosition === "top";
  let m = Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", gap: top ? "4px" : "8px", "flex-direction": top ? "column" : "row" });
  if (variant === "primary") m = m.padding({ top: 12, bottom: 10 }).css(line(active ? Colors.primary : "transparent", 3));
  Element("span", { modifier: m }, () => {
    // Without a label next to the icon, the badge sits on the icon's corner, as in a navigation bar.
    const { icon, badge } = tab;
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
