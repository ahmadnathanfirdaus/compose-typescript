import { emit, LocalContentColor, LocalTextStyle, Modifier, type Content, type ModifierChain, type TextStyle, type WithTag } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { textColorOf, type TextColor } from "../theme/color-roles.ts";
import { TextStyles, TextTransforms } from "../theme/theme.ts";
import { InheritText, LocalInheritsText } from "./inherited-text.ts";

export type TypographyVariant = keyof typeof TextStyles | "inherit";
export interface TypographyDefaults extends Look<"content"> {
  /** Default: "body1", or "inherit" inside of a component with a text style of its own, such as a button */
  variant?: TypographyVariant;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { typography: TypographyDefaults }
}
export interface TypographyProps extends WithTag, TypographyDefaults {
  /** A color of the theme, or any CSS color. Default: that of the text around it */
  color?: TextColor;
  /** Default: "inherit", as the text around it */
  align?: "left" | "center" | "right" | "justify" | "start" | "end" | "inherit";
  /** One line, with three dots where it ends. */
  noWrap?: boolean;
  /** A little room below, for a heading. */
  gutterBottom?: boolean;
}

/** What each variant is on the page. Others are a `<span>`. Headings have to be in their order, so say `as` where that differs. */
const TAGS = { h1: "h1", h2: "h2", h3: "h3", h4: "h4", h5: "h5", h6: "h6", subtitle1: "h6", subtitle2: "h6", body1: "p", body2: "p", inherit: "p" } as const;

const styleOf = (variant: TypographyVariant): TextStyle => (variant === "inherit" ? LocalTextStyle.current : TextStyles[variant]);
/** Internal: the CSS of a variant, for components with a text of their own. */
export const variantModifier = (variant: TypographyVariant): ModifierChain => {
  const m = Modifier.css(textCss({ style: styleOf(variant) }));
  return variant === "button" || variant === "overline" ? m.css({ "text-transform": TextTransforms[variant] }) : m;
};
/** Around such a component there is a style already, from it or from ProvideTextStyle(). */
const isInside = (): boolean => LocalInheritsText.current || Object.keys(LocalTextStyle.current).length > 0;

interface TypographyWidget {
  (text: string | number, props?: TypographyProps): void;
  (props: TypographyProps, content: Content): void;
  (content: Content): void;
}
/**
 * Text in one of the styles of the theme: `Typography("Orders", { variant: "h4", as: "h1" })`. With content instead of a text it is
 * one paragraph of mixed text, and what is inside takes over its style:
 *
 *   Typography({ variant: "body2" }, () => { Typography("Read the "); Link({ href: "/terms" }, () => Typography("terms")); });
 */
export const Typography: TypographyWidget = (a: string | number | TypographyProps | Content, b?: TypographyProps | Content): void => {
  const isText = typeof a === "string" || typeof a === "number";
  const props = (isText ? b ?? {} : typeof a === "function" ? {} : a) as TypographyProps;
  const p = { ...props, ...lookFor("typography", props) };
  const inside = p.variant === undefined && isInside();
  const variant = p.variant ?? (inside ? "inherit" : "body1");
  const color = p.colors?.content ?? (p.color === undefined ? LocalContentColor.current : textColorOf(p.color));
  let m = variantModifier(variant);
  if (color) m = m.color(color);
  if (p.align && p.align !== "inherit") m = m.css({ "text-align": p.align });
  if (p.noWrap) m = m.css({ overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap", ...(inside && { display: "block" }) });
  if (p.gutterBottom) m = m.css({ "margin-bottom": "0.35em" });
  const tag = p.as ?? (inside ? "span" : TAGS[variant as keyof typeof TAGS] ?? "span");
  const shown = m.overrideWith(lookModifier(p)).overrideWith(p.modifier).toProps();
  if (isText) emit(tag, { ...shown, text: String(a) });
  else emit(tag, shown, () => InheritText((typeof a === "function" ? a : b) as Content));
};
