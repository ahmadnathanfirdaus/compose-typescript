import { Modifier, rememberIsCurrentPath, type Content, type ModifierChain } from "../../framework.ts";
import { BadgedBox } from "../content/badge.ts";
import { Pressable, type PressableProps } from "../content/pressable.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Text } from "../text/text.ts";
import { Colors, Sizes, Spacing, Typography } from "../theme/theme.ts";
import { PlaceIcon, placeLook, type PlaceColors } from "./chosen-key.ts";

/** `icon` is the color of the icon while the item is selected. */
export interface NavigationItemLook extends Look<PlaceColors | "icon", "icon" | "label"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { navigationBarItem: NavigationItemLook; navigationRailItem: NavigationItemLook; navigationDrawerItem: NavigationItemLook }
}

export interface NavigationItemProps extends PressableProps, NavigationItemLook {
  label: string;
  icon: Content;
  /** Shown while selected, typically the filled version of the icon. */
  selectedIcon?: Content;
  /** With href this follows the address: the page itself and every page below it. */
  selected?: boolean;
  /** A Badge(). Put its meaning in contentDescription as well, e.g. "Friends, 3 requests". */
  badge?: Content;
  /** "never" keeps the label as a tooltip and for screen readers. */
  labelVisibility?: "always" | "selected" | "never";
  /** The same as `colors.content`. */
  color?: string;
  /** The same as `colors.selectedContent`. */
  selectedColor?: string;
  /** The key below the item that is open, as `colors.selected`. "transparent" for none. */
  indicatorColor?: string;
}

const rememberSelected = (p: NavigationItemProps): boolean =>
  p.selected ?? (p.href !== undefined && rememberIsCurrentPath(p.href));

const colorsOf = (p: NavigationItemProps) => {
  const { icon: _, ...colors } = p.colors ?? {};
  return { ...colors, content: p.color ?? colors.content, selectedContent: p.selectedColor ?? colors.selectedContent, selected: p.indicatorColor ?? colors.selected };
};
const itemModifier = (p: NavigationItemProps, selected: boolean): ModifierChain => {
  const colors = colorsOf(p);
  // On a bar it needs a line around it, because the two are nearly the same color.
  return placeLook(selected, { colors: { ...colors, border: colors.border ?? (colors.selected ? undefined : Colors.outline) } })
    // "true" for a section; Link itself says "page" when it is exactly the open page.
    .attrs({ "aria-current": selected ? "true" : undefined });
};

const iconOf = (p: NavigationItemProps, selected: boolean): Content => () =>
  PlaceIcon(selected, { ...colorsOf(p), icon: p.colors?.icon }, (selected && p.selectedIcon) || p.icon, p.parts?.icon);

/**
 * Large text of the browser makes labels larger only as far as eleven letters fit into their share of the bar, or they would be
 * cut off. The same for every label, so that they look alike.
 */
const SHARE_SIZE = `min(${Typography.labelSmall.fontSize}, max(11px, 15cqi))`;

/** Icon above its label, for bars and rails. With `isShare` its width comes from the bar, not from the label. */
export const StackedNavigationItem = (p: NavigationItemProps, place: ModifierChain, isShare = false): void => {
  const { label, labelVisibility = "always", badge, contentDescription } = p;
  const selected = rememberSelected(p);
  const showLabel = labelVisibility === "always" || (labelVisibility === "selected" && selected);
  Pressable({
    href: p.href, newTab: p.newTab, onClick: p.onClick, enabled: p.enabled,
    contentDescription: contentDescription ?? (showLabel ? undefined : label),
    modifier: itemModifier(p, selected)
      .css({ display: "flex", "flex-direction": "column", "align-items": "center", "justify-content": "center", gap: "1px", "min-width": "0" })
      // More at the top, where a badge stands above the icon.
      .heightIn({ min: Sizes.row }).padding({ horizontal: 2, top: 7, bottom: 4 })
      .attrs({ title: labelVisibility === "never" ? label : undefined }).then(isShare ? Modifier.css({ "container-type": "inline-size" }) : undefined).then(place)
      .overrideWith(lookModifier({ ...p, textStyle: undefined })).overrideWith(p.modifier),
  }, () => {
    const icon = iconOf(p, selected);
    if (badge) BadgedBox({ badge }, icon);
    else icon();
    if (showLabel) {
      Text(label, {
        style: { ...Typography.labelSmall, fontWeight: selected ? 700 : 500, lineHeight: 1.2, ...(isShare && { fontSize: SHARE_SIZE }), ...p.textStyle }, softWrap: false, overflow: "ellipsis",
        modifier: Modifier.css({ "max-width": "100%" }).overrideWith(p.parts?.label),
      });
    }
  });
};

/** Icon next to its label, for drawers. */
export const NavigationDrawerItem = (props: NavigationItemProps): void => {
  const p = { ...props, ...lookFor("navigationDrawerItem", props) };
  const selected = rememberSelected(p);
  Pressable({
    href: p.href, newTab: p.newTab, onClick: p.onClick, enabled: p.enabled, contentDescription: p.contentDescription,
    modifier: itemModifier(p, selected).css({ display: "flex", "align-items": "center", gap: "12px", "flex-shrink": "0" })
      .fillMaxWidth().heightIn({ min: Sizes.row }).padding({ horizontal: Spacing.medium, vertical: 6 })
      .overrideWith(lookModifier({ ...p, textStyle: undefined })).overrideWith(p.modifier),
  }, () => {
    iconOf(p, selected)();
    Text(p.label, { style: { fontWeight: selected ? 700 : 500, ...p.textStyle }, modifier: Modifier.weight(1).overrideWith(p.parts?.label) });
    p.badge?.();
  });
};
