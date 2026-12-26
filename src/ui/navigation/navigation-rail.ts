import { Modifier, px, Element, type Content, type ModifierChain, type Size } from "../../framework.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import { barColors } from "../scaffold/bar-look.ts";
import { Colors, Spacing } from "../theme/theme.ts";
import type { NavigationContainerLook, NavigationContainerProps } from "./navigation-bar.ts";
import { StackedNavigationItem, type NavigationItemProps } from "./navigation-item.ts";

declare module "../look/customize.ts" {
  interface ComponentLooks { navigationRail: NavigationContainerLook }
}

/** Turned sideways, the notch of a phone is on this side. */
export const withSafeArea = (width: Size): string => `calc(${px(width)} + env(safe-area-inset-left))`;

/** A column at the side that stays in view. Scaffold says where it starts, for a rail below the top bar. */
export const sideColumn = (width: Size, p: NavigationContainerProps): ModifierChain => Modifier
  .position("sticky", { top: "var(--k-side-top, 0px)" }).zIndex(30)
  .css({
    display: "flex", "flex-direction": "column", "flex-shrink": "0", "align-self": "flex-start", "overflow-y": "auto", "scrollbar-width": "thin",
    height: "calc(100dvh - var(--k-side-top, 0px))", "border-inline-end": `1px solid ${p.colors?.border ?? Colors.outline}`,
  })
  .width(withSafeArea(width)).then(barColors(p, Colors.surface)).semantics(p.label);

export interface NavigationRailProps extends NavigationContainerProps {
  /** Above the items: a menu button, a logo, or a FloatingActionButton. */
  header?: Content;
}
/** Three to seven main pages at the side, for tablets and small windows. */
export const NavigationRail = (props: NavigationRailProps, content: Content): void => {
  const p = { ...props, ...lookFor("navigationRail", props) };
  Element("nav", {
    modifier: sideColumn("max(88px, 5.5rem)", p).css({ "align-items": "center", gap: "6px" })
      .padding({ vertical: Spacing.medium, right: 6, left: "calc(6px + env(safe-area-inset-left))" }).overrideWith(lookModifier(p)).overrideWith(p.modifier),
  }, () => {
    p.header?.();
    content();
  });
};

/** One page in a navigation rail. */
export const NavigationRailItem = (props: NavigationItemProps): void =>
  StackedNavigationItem({ ...props, ...lookFor("navigationRailItem", props) }, Modifier.fillMaxWidth().padding({ top: 9, bottom: 7 }).css({ "flex-shrink": "0" }));
