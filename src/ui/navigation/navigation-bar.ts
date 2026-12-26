import { Modifier, Element, type Content, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { barColors, risesOverContent } from "../scaffold/bar-look.ts";
import { Colors } from "../theme/theme.ts";
import { StackedNavigationItem, type NavigationItemProps } from "./navigation-item.ts";

/** `border` is the line between it and the page. */
export interface NavigationContainerLook extends Look<"container" | "content" | "border"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { navigationBar: NavigationContainerLook }
}

export interface NavigationContainerProps extends WithModifier, NavigationContainerLook {
  /** Name of this navigation, e.g. "Main menu". */
  label: string;
  /** The same as `colors.container`. */
  color?: string;
  /** The same as `colors.content`. */
  contentColor?: string;
}

/**
 * Three to five main pages along the bottom of a phone. Stays in view, and keeps clear of the home indicator.
 * In a Scaffold its height is `bottomBarHeight`.
 */
export const NavigationBar = (props: NavigationContainerProps, content: Content): void => {
  const p = { ...props, ...lookFor("navigationBar", props) };
  Element("nav", {
    modifier: Modifier.position("sticky", { bottom: 0 }).zIndex(40).fillMaxWidth()
      .css({
        display: "flex", "justify-content": "center", gap: "4px", "border-top": `1px solid ${p.colors?.border ?? Colors.outline}`,
        "min-height": "calc(var(--k-bottom-bar-height, 64px) + env(safe-area-inset-bottom))",
      })
      .padding({ horizontal: 6, top: 5, bottom: "calc(6px + env(safe-area-inset-bottom))" })
      .then(barColors(p, Colors.surface)).then(risesOverContent()).semantics(p.label).overrideWith(lookModifier(p)).overrideWith(p.modifier),
  }, content);
};

/** One page in a navigation bar. */
export const NavigationBarItem = (props: NavigationItemProps): void =>
  StackedNavigationItem({ ...props, ...lookFor("navigationBarItem", props) }, Modifier.css({ flex: "1 1 0" }).widthIn({ max: 168 }), true);
