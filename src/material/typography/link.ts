import { Link as PlainLink, mix, type Content, type WithModifier } from "../../framework.ts";
import { emitButton, pressReset } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { textColorOf, type TextColor } from "../theme/color-roles.ts";
import { InheritText } from "./inherited-text.ts";
import { variantModifier, type TypographyVariant } from "./typography.ts";

export interface LinkDefaults extends Look<"content"> {
  /** When the line below it is there. Without one, only the color tells that it is a link, which not everybody sees. Default: "always" */
  underline?: "always" | "hover" | "none";
  /** Default: "primary" */
  color?: TextColor;
  /** Default: "inherit", the style of the text around it */
  variant?: TypographyVariant;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { link: LinkDefaults }
}
export interface LinkProps extends WithModifier, LinkDefaults {
  /** Path within the site ("/services"), an anchor ("#contact"), or an external URL. Without it, it is a button that looks like a link. */
  href?: string;
  newTab?: boolean;
  /** Another language for `href`. */
  locale?: string;
  onClick?: () => void;
  /** Name for screen readers when the content is not text. */
  contentDescription?: string;
}

/** A link in the look of the theme: `Link({ href: "/terms" }, () => Typography("Terms"))`. */
export const Link = (props: LinkProps, content: Content): void => {
  const p = { ...props, ...lookFor("link", props) };
  const { underline = "always", href, contentDescription } = p;
  const color = p.colors?.content ?? textColorOf(p.color ?? "primary");
  let m = variantModifier(p.variant ?? "inherit").color(color).css({ "text-decoration-line": underline === "always" ? "underline" : "none" });
  if (underline === "always") m = m.css({ "text-decoration-color": mix(color === "inherit" ? "currentColor" : color, 40, "transparent") }).hover((at) => at.css({ "text-decoration-color": "currentColor" }));
  if (underline === "hover") m = m.hover((at) => at.css({ "text-decoration-line": "underline" }));
  const look = m.overrideWith(lookModifier(p));
  const inside = () => InheritText(content);
  if (href !== undefined) return PlainLink({ href, newTab: p.newTab, locale: p.locale, onClick: p.onClick, contentDescription, modifier: look.overrideWith(p.modifier) }, inside);
  const button = pressReset().attrs({ "aria-label": contentDescription }).css({ cursor: "pointer", "vertical-align": "baseline", "user-select": "none", "-webkit-user-select": "none" });
  emitButton({ onClick: p.onClick }, button.then(look).overrideWith(p.modifier), inside);
};
