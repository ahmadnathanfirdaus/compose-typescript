import type { Content } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { contentColorFor } from "../content/content-color.ts";
import { Element, type WithModifier } from "../element.ts";
import { barScroll } from "./scroll-behavior.ts";

export interface BottomAppBarProps extends WithModifier {
  /** What the actions are for, e.g. "Edit photo". */
  label?: string;
  /** At the end of the bar. */
  floatingActionButton?: Content;
  /** Leave while scrolling down, return while scrolling up. */
  hideOnScroll?: boolean;
  color?: string;
  contentColor?: string;
}
/** Actions for the page, within reach of a thumb. For links to other pages, use NavigationBar. */
export const BottomAppBar = (p: BottomAppBarProps, actions: Content): void => {
  const { hideOnScroll, color = Colors.surfaceContainer } = p;
  let bar = Modifier.position("sticky", { bottom: 0 }).zIndex(40)
    .css({ display: "flex", "align-items": "center", gap: "4px", "box-sizing": "content-box", "min-height": "var(--k-bottom-bar-height, 64px)" })
    .padding({ horizontal: 12, bottom: "env(safe-area-inset-bottom)" })
    .background(color).color(p.contentColor ?? contentColorFor(color) ?? "inherit").semantics({ role: "group", label: p.label });
  if (hideOnScroll) bar = bar.then(barScroll("bottom", { hide: true, threshold: 0 }));
  Element("div", { modifier: bar.then(p.modifier) }, () => {
    actions();
    const { floatingActionButton: fab } = p;
    if (fab) Element("div", { modifier: Modifier.css({ "margin-inline-start": "auto", display: "flex" }) }, fab);
  });
};
