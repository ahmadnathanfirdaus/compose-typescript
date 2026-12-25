import type { Content } from "../../runtime/composer.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { px, type Size } from "../../style/modifier.ts";
import { Colors, Motion } from "../../style/theme.ts";
import { Element } from "../element.ts";
import type { NavigationContainerProps } from "./navigation-bar.ts";
import { sideColumn } from "./navigation-rail.ts";

export interface PermanentNavigationDrawerProps extends NavigationContainerProps {
  width?: Size;
}
const sheet = (p: PermanentNavigationDrawerProps) =>
  sideColumn(p.width ?? 300, p.color ?? Colors.surface, p.contentColor).css({ gap: "4px" }).padding({ horizontal: 12, vertical: 12, left: "calc(12px + env(safe-area-inset-left))" }).semantics(p.label);

/** A menu that is always there, for wide screens. Fill it with NavigationDrawerItem(), titles, and dividers. */
export const PermanentNavigationDrawer = (p: PermanentNavigationDrawerProps, content: Content): void => {
  Element("nav", { modifier: sheet(p).then(p.modifier) }, content);
};

const useDismissibleCss = widgetCss("dismissible-drawer", [
  `@media (prefers-reduced-motion:no-preference){[data-k-drawer=dismissible]{transition:margin-inline-start ${Motion.medium} ${Motion.standard},visibility ${Motion.medium}}}`,
]);
export interface DismissibleNavigationDrawerProps extends PermanentNavigationDrawerProps {
  /** Set aria-expanded on the button that changes it. */
  open: boolean;
}
/** A menu that slides in next to the content and makes it narrower. */
export const DismissibleNavigationDrawer = (p: DismissibleNavigationDrawerProps, content: Content): void => {
  const { open, width = 300 } = p;
  useDismissibleCss();
  Element("nav", {
    // Invisible as well as out of view, so Tab and screen readers do not find a closed menu.
    modifier: sheet(p).css({ "margin-inline-start": open ? "0" : `calc(-1 * (${px(width)} + env(safe-area-inset-left)))`, visibility: open ? "visible" : "hidden" })
      .attr("data-k-drawer", "dismissible").then(p.modifier),
  }, content);
};
