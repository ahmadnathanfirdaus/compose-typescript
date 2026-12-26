import { BasicBadgedBox, Element, Modifier, remember, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { createTransition, FontWeights, TextStyles } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";

export interface BadgeDefaults extends Look<"container" | "content" | "border", "badge"> {
  /** "dot" is a small disc without a number. Default: "standard" */
  variant?: "standard" | "dot";
  /** Default: "default", no color of its own: it takes that of the text */
  color?: "default" | ColorName;
  /** Above this it shows "99+". Default: 99 */
  max?: number;
  /** What the content looks like. A badge lies further inside of something round. Default: "rectangular" */
  overlap?: "rectangular" | "circular";
  /** The corner. "start" and "end" follow the reading direction. Default: `{ vertical: "top", horizontal: "end" }` */
  anchorOrigin?: { vertical?: "top" | "bottom"; horizontal?: "start" | "end" };
  /** Shows a 0 as well. */
  showZero?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { badge: BadgeDefaults }
}
export interface BadgeProps extends WithModifier, BadgeDefaults {
  /** A number, a few letters, or something else, such as a small icon. */
  badgeContent?: number | string | Content;
  /** Takes the badge away, and it shrinks. It also goes when there is nothing in it, or a 0. */
  invisible?: boolean;
  /** What it means, e.g. "4 unread messages". Without it, screen readers read the number, and nothing for a dot. */
  contentDescription?: string;
}

const lookOf = (p: BadgeDefaults, isShown: boolean): ModifierChain => {
  const { variant, color = "default", colors = {} } = p;
  const role = color === "default" ? undefined : colorRole(color);
  const container = colors.container ?? role?.main;
  const content = colors.content ?? (colors.container ? contrastTextOn(colors.container) : role?.contrastText);
  const isDot = variant === "dot";
  let m = Modifier.css({
    display: "flex", "flex-wrap": "wrap", "align-items": "center", "align-content": "center", "justify-content": "center", position: "relative", "z-index": "1", "line-height": "1",
    "font-family": TextStyles.body1.fontFamily!, "font-weight": FontWeights.medium, "font-size": "0.75rem", scale: isShown ? "1" : "0",
  }).transition(createTransition("scale", { duration: isShown ? "enteringScreen" : "leavingScreen" }));
  m = isDot ? m.height(8).widthIn({ min: 8 }).borderRadius("4px") : m.height(20).widthIn({ min: 20 }).padding({ horizontal: 6 }).borderRadius("10px");
  if (container) m = m.css({ "background-color": container }).then(forcedEdge());
  if (content) m = m.color(content);
  if (colors.border) m = m.border(1, colors.border);
  return m.overrideWith(lookModifier(p));
};

/**
 * A small number, or a dot, on the corner of something else: `Badge({ badgeContent: 4, color: "primary" }, () => MailIcon())`. It grows
 * and shrinks when it comes and goes, and lets presses through to what is below it.
 */
export const Badge = (props: BadgeProps, content: Content): void => {
  const p = { ...props, ...lookFor("badge", props) };
  const { badgeContent, max = 99, variant = "standard", overlap, anchorOrigin = {}, contentDescription } = p;
  const isDot = variant === "dot";
  const isShown = !p.invisible && (isDot || (badgeContent === 0 ? p.showZero === true : badgeContent !== undefined && badgeContent !== ""));
  // While it shrinks it shows what it showed before.
  const last = remember(() => ({ badgeContent }));
  if (isShown) last.badgeContent = badgeContent;
  const shown = isDot ? undefined : last.badgeContent;
  const text = typeof shown === "number" ? (shown > max ? `${max}+` : String(shown)) : typeof shown === "string" ? shown : undefined;
  const says = isShown && contentDescription ? { role: "img", "aria-label": contentDescription } : { "aria-hidden": isShown && !isDot ? undefined : "true" };
  BasicBadgedBox({
    vertical: anchorOrigin.vertical, horizontal: anchorOrigin.horizontal, overlap: overlap === "circular" ? "14%" : 0, grows: "center",
    badge: () => Element("span", { modifier: lookOf(p, isShown).attrs(says).overrideWith(p.parts?.badge), ...(text !== undefined && { text }) }, typeof shown === "function" ? shown : undefined),
    modifier: Modifier.css({ "vertical-align": "middle" }).overrideWith(p.modifier),
  }, content);
};
