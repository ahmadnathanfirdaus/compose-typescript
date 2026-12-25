import type { Content } from "../../runtime/composer.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { BadgedBox } from "../content/badge.ts";
import { Pressable, type PressableProps } from "../content/pressable.ts";
import { stateLayer } from "../content/state-layer.ts";
import { Element } from "../element.ts";
import { Text } from "../text/text.ts";
import { rememberIsCurrentPath } from "./current-path.ts";

export interface NavigationItemProps extends PressableProps {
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
  color?: string;
  selectedColor?: string;
  /** The shape behind the icon, or behind the whole item in a drawer. "transparent" for none. */
  indicatorColor?: string;
}

const rememberSelected = (p: NavigationItemProps): boolean =>
  p.selected ?? (p.href !== undefined && rememberIsCurrentPath(p.href));

const itemModifier = (p: NavigationItemProps, selected: boolean): ModifierChain =>
  Modifier.color(selected ? p.selectedColor ?? Colors.onPrimaryContainer : p.color ?? Colors.muted)
    .alpha(p.enabled === false ? 0.5 : 1).then(stateLayer(p.enabled))
    // Bars cut off or touch the edge of the screen, so the focus ring goes inside.
    .focus((m) => m.css({ "outline-offset": "-3px" }))
    // "true" for a section; Link itself says "page" when it is exactly the open page.
    .attrs({ "aria-current": selected ? "true" : undefined });

const iconOf = (p: NavigationItemProps, selected: boolean) => (selected && p.selectedIcon) || p.icon;

/** Icon above its label, for bars and rails. */
export const StackedNavigationItem = (p: NavigationItemProps, place: ModifierChain): void => {
  const { label, labelVisibility = "always", badge, contentDescription } = p;
  const selected = rememberSelected(p);
  const showLabel = labelVisibility === "always" || (labelVisibility === "selected" && selected);
  Pressable({
    href: p.href, newTab: p.newTab, onClick: p.onClick, enabled: p.enabled,
    contentDescription: contentDescription ?? (showLabel ? undefined : label),
    modifier: Modifier
      .css({ display: "flex", "flex-direction": "column", "align-items": "center", "justify-content": "center", gap: "4px", "min-width": "0" })
      .heightIn({ min: 48 }).then(itemModifier(p, selected))
      .attrs({ title: labelVisibility === "never" ? label : undefined }).then(place).then(p.modifier),
  }, () => {
    Element("span", {
      modifier: Modifier.css({ display: "grid", "place-items": "center", "max-width": "100%" }).width(56).height(32).borderRadius(Shapes.full)
        .background(selected ? p.indicatorColor ?? Colors.primaryContainer : "transparent").transition("background-color 150ms ease"),
    }, () => {
      const icon = iconOf(p, selected);
      if (badge) BadgedBox({ badge }, icon);
      else icon();
    });
    if (showLabel) Text(label, { fontSize: "0.75rem", fontWeight: selected ? 700 : 500, lineHeight: 1.3, softWrap: false, overflow: "ellipsis", modifier: Modifier.padding({ horizontal: 4 }) });
  });
};

/** Icon next to its label, for drawers. */
export const NavigationDrawerItem = (p: NavigationItemProps): void => {
  const selected = rememberSelected(p);
  Pressable({
    href: p.href, newTab: p.newTab, onClick: p.onClick, enabled: p.enabled, contentDescription: p.contentDescription,
    modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "12px", "flex-shrink": "0" })
      .fillMaxWidth().heightIn({ min: 48 }).padding({ horizontal: 16, vertical: 8 }).borderRadius(Shapes.full)
      .background(selected ? p.indicatorColor ?? Colors.primaryContainer : "transparent").then(itemModifier(p, selected)).then(p.modifier),
  }, () => {
    iconOf(p, selected)();
    Text(p.label, { fontWeight: selected ? 700 : 500, modifier: Modifier.weight(1) });
    p.badge?.();
  });
};
