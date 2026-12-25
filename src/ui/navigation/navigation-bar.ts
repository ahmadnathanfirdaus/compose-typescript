import type { Content } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { contentColorFor } from "../content/content-color.ts";
import { Element, type WithModifier } from "../element.ts";
import { StackedNavigationItem, type NavigationItemProps } from "./navigation-item.ts";

export interface NavigationContainerProps extends WithModifier {
  /** Name of this navigation, e.g. "Main menu". */
  label: string;
  color?: string;
  contentColor?: string;
}

/**
 * Three to five main pages along the bottom of a phone. Stays in view, and keeps clear of the home indicator.
 * In a Scaffold its height is `bottomBarHeight`.
 */
export const NavigationBar = (p: NavigationContainerProps, content: Content): void => {
  const color = p.color ?? Colors.surfaceContainer;
  Element("nav", {
    modifier: Modifier.position("sticky", { bottom: 0 }).zIndex(40).fillMaxWidth()
      .css({ display: "flex", "justify-content": "center", "min-height": "var(--k-bottom-bar-height, 64px)" })
      .padding({ bottom: "env(safe-area-inset-bottom)" })
      .background(color).color(p.contentColor ?? contentColorFor(color) ?? "inherit").semantics(p.label).then(p.modifier),
  }, content);
};

export const NavigationBarItem = (p: NavigationItemProps): void => StackedNavigationItem(p, Modifier.css({ flex: "1 1 0" }).widthIn({ max: 168 }));
