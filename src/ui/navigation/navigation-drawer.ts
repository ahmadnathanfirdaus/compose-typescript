import { BasicDismissibleNavigationDrawer, Element, type Content, type Size } from "../../framework.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import { Motion, Spacing } from "../theme/theme.ts";
import type { NavigationContainerLook, NavigationContainerProps } from "./navigation-bar.ts";
import { sideColumn, withSafeArea } from "./navigation-rail.ts";

declare module "../look/customize.ts" {
  interface ComponentLooks { permanentNavigationDrawer: NavigationContainerLook; dismissibleNavigationDrawer: NavigationContainerLook }
}

export interface PermanentNavigationDrawerProps extends NavigationContainerProps {
  width?: Size;
}
const sheet = (p: PermanentNavigationDrawerProps) =>
  sideColumn(p.width ?? 300, p).css({ gap: "4px" }).padding({ horizontal: Spacing.medium, vertical: Spacing.medium, left: "calc(12px + env(safe-area-inset-left))" })
    .overrideWith(lookModifier(p));

/** A menu that is always there, for wide screens. Fill it with NavigationDrawerItem(), titles, and dividers. */
export const PermanentNavigationDrawer = (props: PermanentNavigationDrawerProps, content: Content): void => {
  const p = { ...props, ...lookFor("permanentNavigationDrawer", props) };
  Element("nav", { modifier: sheet(p).overrideWith(p.modifier) }, content);
};

export interface DismissibleNavigationDrawerProps extends PermanentNavigationDrawerProps {
  /** Set aria-expanded on the button that changes it. */
  open: boolean;
}
/** A menu that slides in next to the content and makes it narrower. */
export const DismissibleNavigationDrawer = (props: DismissibleNavigationDrawerProps, content: Content): void => {
  const p = { ...props, ...lookFor("dismissibleNavigationDrawer", props) };
  const { open, label, width = 300 } = p;
  BasicDismissibleNavigationDrawer({
    open, label, width: withSafeArea(width), duration: Motion.medium, easing: Motion.standard, modifier: sheet(p).overrideWith(p.modifier),
  }, content);
};
