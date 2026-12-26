import { Modifier, Element, type Content, type WithModifier } from "../../framework.ts";
import { Colors, Spacing } from "../theme/theme.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import type { NavigationContainerLook } from "../navigation/navigation-bar.ts";
import { barColors, risesOverContent } from "./bar-look.ts";
import { barScroll } from "./scroll-behavior.ts";

declare module "../look/customize.ts" {
  interface ComponentLooks { bottomAppBar: NavigationContainerLook }
}

export interface BottomAppBarProps extends WithModifier, NavigationContainerLook {
  /** What the actions are for, e.g. "Edit photo". */
  label?: string;
  /** At the end of the bar. */
  floatingActionButton?: Content;
  /** Leave while scrolling down, return while scrolling up. */
  hideOnScroll?: boolean;
  /** The same as `colors.container`. */
  color?: string;
  /** The same as `colors.content`. */
  contentColor?: string;
}
/** Actions for the page, within reach of a thumb. For links to other pages, use NavigationBar. */
export const BottomAppBar = (props: BottomAppBarProps, actions: Content): void => {
  const p = { ...props, ...lookFor("bottomAppBar", props) };
  let bar = Modifier.position("sticky", { bottom: 0 }).zIndex(40)
    .css({ display: "flex", "align-items": "center", gap: "4px", "min-height": "calc(var(--k-bottom-bar-height, 64px) + env(safe-area-inset-bottom))", "border-top": `1px solid ${p.colors?.border ?? Colors.outline}` })
    .padding({ horizontal: Spacing.medium, bottom: "env(safe-area-inset-bottom)" })
    .then(barColors(p, Colors.surface)).then(risesOverContent()).semantics({ role: "group", label: p.label });
  if (p.hideOnScroll) bar = bar.then(barScroll("bottom", { hide: true, threshold: 0 }));
  Element("div", { modifier: bar.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, () => {
    actions();
    const { floatingActionButton: fab } = p;
    if (fab) Element("div", { modifier: Modifier.css({ "margin-inline-start": "auto", display: "flex" }) }, fab);
  });
};
