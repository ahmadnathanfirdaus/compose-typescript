import type { Content } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";

export interface BadgeProps extends WithModifier {
  /** Shows nothing at 0. Leave it out for a dot. */
  count?: number;
  /** Above this it shows "99+". */
  max?: number;
  color?: string;
  contentColor?: string;
  /** What it means, e.g. "3 unread messages". Without it a dot is only decoration. */
  label?: string;
}

/** A small number, or a dot when it has none. */
export const Badge = (p: BadgeProps = {}): void => {
  const { count, max = 99, label } = p;
  if (count !== undefined && count <= 0) return;
  const isDot = count === undefined;
  const size = isDot
    ? Modifier.size(8)
    : Modifier.widthIn({ min: "1.125rem" }).height("1.125rem").padding({ horizontal: "0.3125rem" })
      .css({ "font-size": "0.6875rem", "font-weight": "700", "line-height": "1.125rem", "text-align": "center", "white-space": "nowrap" });
  Element("span", {
    modifier: size.css({ display: "inline-block", "flex-shrink": "0" }).borderRadius(Shapes.full)
      .background(p.color ?? Colors.error).color(p.contentColor ?? Colors.onError)
      .attrs(label ? { role: "img", "aria-label": label } : { "aria-hidden": isDot ? "true" : undefined })
      .then(p.modifier),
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
