import { Modifier, Element, type Content, type WithModifier } from "../../framework.ts";
import { forcedShape, textCss } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, Shapes, Typography } from "../theme/theme.ts";

export interface BadgeLook extends Look<"container" | "content"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { badge: BadgeLook }
}
export interface BadgeProps extends WithModifier, BadgeLook {
  /** Shows nothing at 0. Leave it out for a dot. */
  count?: number;
  /** Above this it shows "99+". */
  max?: number;
  /** The same as `colors.container`. */
  color?: string;
  /** The same as `colors.content`. */
  contentColor?: string;
  /** What it means, e.g. "3 unread messages". Without it a dot is only decoration. */
  label?: string;
}

/** A small number, or a dot when it has none. It only informs, so it lies flat. */
export const Badge = (props: BadgeProps = {}): void => {
  const p = { ...props, ...lookFor("badge", props) };
  const { count, max = 99, label, colors = {} } = p;
  if (count !== undefined && count <= 0) return;
  const isDot = count === undefined;
  const size = isDot
    ? Modifier.size(10).borderRadius(`calc(${Shapes.extraSmall} / 2)`).then(forcedShape("fill"))
    : Modifier.css(textCss({ style: Typography.labelSmall })).widthIn({ min: "1.25rem" }).height("1.25rem").padding({ horizontal: "0.3125rem" }).borderRadius(Shapes.extraSmall)
      .css({ "line-height": "1.25rem", "text-align": "center", "white-space": "nowrap", "font-variant-numeric": "tabular-nums", outline: "1px solid transparent", "outline-offset": "-1px" });
  Element("span", {
    modifier: size.css({ display: "inline-block", "flex-shrink": "0" })
      .background(colors.container ?? p.color ?? Colors.error).color(colors.content ?? p.contentColor ?? Colors.onError)
      .attrs(label ? { role: "img", "aria-label": label } : { "aria-hidden": isDot ? "true" : undefined })
      .overrideWith(lookModifier(p)).overrideWith(p.modifier),
    text: isDot ? "" : count > max ? `${max}+` : String(count),
  });
};

export interface BadgedBoxProps extends WithModifier {
  badge: Content;
}
/** Puts a badge on the top corner of an icon, on the side where a line of text ends. */
export const BadgedBox = (p: BadgedBoxProps, content: Content): void => {
  Element("span", { modifier: Modifier.position("relative").css({ display: "inline-grid", "flex-shrink": "0" }).then(p.modifier) }, () => {
    content();
    // Anchored at the inner corner, so a longer number grows away from the icon.
    Element("span", {
      modifier: Modifier.position("absolute")
        .css({ display: "flex", "inset-block-end": "calc(100% - 10px)", "inset-inline-start": "calc(100% - 10px)", "pointer-events": "none" }),
    }, p.badge);
  });
};
