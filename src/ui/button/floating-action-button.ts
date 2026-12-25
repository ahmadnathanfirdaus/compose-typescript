import type { Content } from "../../runtime/composer.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type Size } from "../../style/modifier.ts";
import { Colors, Motion } from "../../style/theme.ts";
import { contentColorFor } from "../content/content-color.ts";
import { shadowOf, type Elevation } from "../content/elevation.ts";
import { Pressable, type PressableProps } from "../content/pressable.ts";
import { stateLayer, touchTarget } from "../content/state-layer.ts";
import { Element } from "../element.ts";

interface FabLook extends PressableProps {
  color?: string;
  contentColor?: string;
  shape?: Size;
  shadowElevation?: Elevation;
}
const lookOf = ({ color = Colors.primaryContainer, contentColor, shape, shadowElevation = 3, enabled = true }: FabLook, height: number, corner: Size) => {
  const shadow = shadowOf(shadowElevation);
  const m = Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", "flex-shrink": "0" })
    .height(height).borderRadius(shape ?? corner).background(color).color(contentColor ?? contentColorFor(color) ?? "inherit").alpha(enabled ? 1 : 0.5)
    .then(stateLayer(enabled, shadow));
  return shadow ? m.shadow(shadow) : m;
};

const SIZES = { small: [40, 12], regular: [56, 16], large: [96, 28] } as const;

export interface FloatingActionButtonProps extends FabLook {
  /** Required, because it only shows an icon. */
  contentDescription: string;
  size?: keyof typeof SIZES;
}
/** The main action of a page. Scaffold puts it in the corner. */
export const FloatingActionButton = (p: FloatingActionButtonProps, icon: Content): void => {
  const [side, corner] = SIZES[p.size ?? "regular"];
  const look = lookOf(p, side, corner).width(side);
  Pressable({
    href: p.href, newTab: p.newTab, onClick: p.onClick, enabled: p.enabled, contentDescription: p.contentDescription,
    modifier: (side < 44 ? look.then(touchTarget()) : look).then(p.modifier),
  }, icon);
};

const useExtendedCss = widgetCss("extended-fab", [
  `@media (prefers-reduced-motion:no-preference){[data-k-fab-text]{transition:grid-template-columns ${Motion.medium} ${Motion.standard}}}`,
]);
export interface ExtendedFloatingActionButtonProps extends FabLook {
  text: string;
  icon?: Content;
  /** false leaves only the icon, for instance while the page is scrolled. The name for screen readers stays. */
  expanded?: boolean;
}
export const ExtendedFloatingActionButton = (p: ExtendedFloatingActionButtonProps): void => {
  const { text, icon, expanded = true } = p;
  useExtendedCss();
  Pressable({
    href: p.href, newTab: p.newTab, onClick: p.onClick, enabled: p.enabled, contentDescription: p.contentDescription ?? text,
    modifier: lookOf(p, 56, 16).widthIn({ min: 56 }).padding({ horizontal: 16 }).then(p.modifier),
  }, () => {
    icon?.();
    // A grid column can go from its own width to nothing with CSS alone. The space next to the icon is inside, so it goes too.
    Element("span", {
      modifier: Modifier.css({ display: "grid", "grid-template-columns": expanded || !icon ? "1fr" : "0fr" }).attr("data-k-fab-text", ""),
    }, () => {
      Element("span", { modifier: Modifier.css({ overflow: "hidden", "min-width": "0" }) }, () => {
        Element("span", {
          modifier: Modifier.css({ display: "block", "white-space": "nowrap", "font-weight": "600", "padding-inline": icon ? "12px 4px" : "4px" }), text,
        });
      });
    });
  });
};
