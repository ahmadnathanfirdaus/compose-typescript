import { touchTarget, widgetCss, Modifier, Element, type Content, type ModifierChain, type Size } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, withModifierColor, type Look } from "../look/customize.ts";
import { PRESSED, raised } from "../look/relief.ts";
import { Colors, Motion, Shapes, Sizes, Typography, type Elevation } from "../theme/theme.ts";
import { contentColorFor } from "../content/content-color.ts";
import { shadowOf } from "../content/elevation.ts";
import { Pressable, type PressableProps } from "../content/pressable.ts";

export interface FloatingActionButtonLook extends Look<"container" | "content" | "edge" | "border"> {}
export interface ExtendedFloatingActionButtonLook extends Look<"container" | "content" | "edge" | "border", "label"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { floatingActionButton: FloatingActionButtonLook; extendedFloatingActionButton: ExtendedFloatingActionButtonLook }
}

interface FabProps extends PressableProps {
  /** The same as `colors.container`. */
  color?: string;
  /** The same as `colors.content`. Follows from `color`. */
  contentColor?: string;
  /** The soft shadow below its side, because it lies above the page. */
  shadowElevation?: Elevation;
}
const lookOf = (p: FabProps & FloatingActionButtonLook, height: Size, corner: Size): ModifierChain => {
  const { colors = {}, shadowElevation = 3, enabled = true } = p;
  const color = colors.container ?? p.color;
  const contentColor = colors.content ?? p.contentColor;
  const key = color === undefined || color === Colors.primary
    ? { color: Colors.primary, contentColor: contentColor ?? Colors.onPrimary, edge: colors.edge ?? Colors.primaryEdge }
    : { color, contentColor: contentColor ?? contentColorFor(color), edge: colors.edge ?? (color === Colors.key || color === Colors.surface ? Colors.keyEdge : undefined) };
  const m = Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", "flex-shrink": "0" })
    .then(raised({ ...key, height: Sizes.edgeLarge, shape: corner, shadow: shadowOf(shadowElevation) })).height(height)
    .then(colors.border ? Modifier.border(1, colors.border) : undefined);
  return enabled ? m : m.overrideWith(Modifier.css({ ...PRESSED, cursor: "not-allowed", opacity: "0.5" }));
};

const SIZES = { small: [Sizes.control, Shapes.small], regular: [Sizes.large, Shapes.medium], large: ["96px", Shapes.extraLarge] } as const;

export interface FloatingActionButtonProps extends FabProps, FloatingActionButtonLook {
  /** Required, because it only shows an icon. */
  contentDescription: string;
  size?: keyof typeof SIZES;
}
/** The main action of a page. Scaffold puts it in the corner. */
export const FloatingActionButton = (props: FloatingActionButtonProps, icon: Content): void => {
  const p = withModifierColor({ ...props, ...lookFor("floatingActionButton", props) });
  const [side, corner] = SIZES[p.size ?? "regular"];
  Pressable({
    href: p.href, newTab: p.newTab, onClick: p.onClick, enabled: p.enabled, contentDescription: p.contentDescription,
    modifier: lookOf(p, side, corner).width(side).then(p.size === "small" ? touchTarget() : undefined).overrideWith(lookModifier(p)).overrideWith(p.modifier),
  }, icon);
};

const useExtendedCss = widgetCss("extended-fab", [
  `@media (prefers-reduced-motion:no-preference){[data-k-fab-text]{transition:grid-template-columns ${Motion.medium} ${Motion.standard}}}`,
]);
export interface ExtendedFloatingActionButtonProps extends FabProps, ExtendedFloatingActionButtonLook {
  text: string;
  icon?: Content;
  /** false leaves only the icon, for instance while the page is scrolled. The name for screen readers stays. */
  expanded?: boolean;
}
/** The main action of a page, with words. */
export const ExtendedFloatingActionButton = (props: ExtendedFloatingActionButtonProps): void => {
  const p = withModifierColor({ ...props, ...lookFor("extendedFloatingActionButton", props) });
  const { text, icon, expanded = true } = p;
  useExtendedCss();
  Pressable({
    href: p.href, newTab: p.newTab, onClick: p.onClick, enabled: p.enabled, contentDescription: p.contentDescription ?? text,
    modifier: lookOf(p, Sizes.large, Shapes.medium).css(textCss({ style: Typography.labelLarge })).widthIn({ min: Sizes.large, max: "100%" })
      // The icon alone is in the middle of a square.
      .padding({ horizontal: `calc((${Sizes.large} - 26px) / 2)` }).overrideWith(lookModifier(p)).overrideWith(p.modifier),
  }, () => {
    icon?.();
    // A grid column can go from its own width to nothing with CSS alone. The space next to the icon is inside, so it goes too.
    Element("span", {
      modifier: Modifier.css({ display: "grid", "min-width": "0", "grid-template-columns": expanded || !icon ? "1fr" : "0fr" }).attr("data-k-fab-text", ""),
    }, () => {
      Element("span", { modifier: Modifier.css({ overflow: "hidden", "min-width": "0" }) }, () => {
        Element("span", {
          modifier: Modifier.css({ display: "block", overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap", "padding-inline": icon ? "10px 4px" : "4px" })
            .overrideWith(p.parts?.label), text,
        });
      });
    });
  });
};
