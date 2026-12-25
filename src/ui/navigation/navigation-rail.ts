import type { Content } from "../../runtime/composer.ts";
import { Modifier, px, type ModifierChain, type Size } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { contentColorFor } from "../content/content-color.ts";
import { Element } from "../element.ts";
import type { NavigationContainerProps } from "./navigation-bar.ts";
import { StackedNavigationItem, type NavigationItemProps } from "./navigation-item.ts";

/** A column at the side that stays in view. Scaffold says where it starts, for a rail below the top bar. */
export const sideColumn = (width: Size, color: string, contentColor?: string): ModifierChain => Modifier
  .position("sticky", { top: "var(--k-side-top, 0px)" }).zIndex(30)
  .css({
    display: "flex", "flex-direction": "column", "flex-shrink": "0", "align-self": "flex-start", "overflow-y": "auto", "scrollbar-width": "thin",
    height: "calc(100dvh - var(--k-side-top, 0px))",
  })
  // Turned sideways, the notch of a phone is on this side.
  .width(`calc(${px(width)} + env(safe-area-inset-left))`).background(color).color(contentColor ?? contentColorFor(color) ?? "inherit");

export interface NavigationRailProps extends NavigationContainerProps {
  /** Above the items: a menu button, a logo, or a FloatingActionButton. */
  header?: Content;
}
/** Three to seven main pages at the side, for tablets and small windows. */
export const NavigationRail = (p: NavigationRailProps, content: Content): void => {
  Element("nav", {
    modifier: sideColumn(80, p.color ?? Colors.surface, p.contentColor).css({ "align-items": "center", gap: "8px" })
      .padding({ vertical: 12, left: "env(safe-area-inset-left)" }).semantics(p.label).then(p.modifier),
  }, () => {
    p.header?.();
    content();
  });
};

export const NavigationRailItem = (p: NavigationItemProps): void => StackedNavigationItem(p, Modifier.fillMaxWidth().heightIn({ min: 56 }).css({ "flex-shrink": "0" }));
