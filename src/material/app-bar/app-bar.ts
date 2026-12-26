import { barScroll, Element, Modifier, widgetCss, type Content, type ModifierChain, type WithTag } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { paperModifier } from "../paper/paper.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import type { Elevation } from "../theme/shadows.ts";
import { Colors, createTransition, INK, ZIndex } from "../theme/theme.ts";
import { contrastTextOn, lightDark } from "../theme/tones.ts";

export type AppBarPosition = "fixed" | "absolute" | "sticky" | "static" | "relative";
export type AppBarColor = "default" | "inherit" | "transparent" | ColorName;

export interface AppBarDefaults extends Look<"container" | "content" | "border"> {
  /**
   * "fixed" stays while the page scrolls and takes no room, so begin the page with an empty Toolbar(). "sticky" stays too and keeps its
   * room. "static" scrolls away. Default: "fixed"
   */
  position?: AppBarPosition;
  /** In dark mode it is gray, unless `enableColorOnDark` says something else. Default: "primary" */
  color?: AppBarColor;
  /** Keeps the color in dark mode. */
  enableColorOnDark?: boolean;
  /** How far it is above the page, 0 to 24. Default: 4 */
  elevation?: Elevation;
  /** The edge that it stays at. Default: "top" */
  anchor?: "top" | "bottom";
  /** Leaves while people scroll down, and returns while they scroll up. */
  hideOnScroll?: boolean;
  /** Lies flat at the top of the page, and only rises once something is below it. */
  elevateOnScroll?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { appBar: AppBarDefaults }
}
export interface AppBarProps extends WithTag, AppBarDefaults {}

const useAppBarCss = widgetCss("material-app-bar", [
  // Important, because the shadow is an atomic class.
  "[data-m-rises]:not([data-k-scrolled]){box-shadow:none!important;background-image:none!important}",
  // While it is away, its shadow would still be seen at the edge.
  "[data-m-app-bar][data-k-hidden]:not(:focus-within){box-shadow:none!important}",
  // A fixed bar would be on every page of paper, on top of the text.
  "@media print{[data-m-app-bar=fixed]{position:absolute!important}}",
]);

const faceOf = ({ color = "primary", enableColorOnDark, colors = {} }: AppBarDefaults): { container: string; content: string } => {
  const { container, content } = colors;
  if (container) return { container, content: content ?? contrastTextOn(container) };
  if (color === "transparent" || color === "inherit") return { container: color === "inherit" ? Colors.backgroundPaper : "transparent", content: content ?? "inherit" };
  const usual = color === "default" ? { container: lightDark(Colors.grey100, Colors.grey900), content: lightDark(INK, "rgb(255 255 255/1)") } : { container: colorRole(color).main, content: colorRole(color).contrastText };
  if (enableColorOnDark) return { container: usual.container, content: content ?? usual.content };
  const lightContent = color === "default" ? Colors.textPrimary : lightDark(usual.content, Colors.textPrimary);
  return { container: lightDark(color === "default" ? Colors.grey100 : usual.container, Colors.backgroundPaper), content: content ?? lightContent };
};

const placeOf = (position: AppBarPosition, anchor: "top" | "bottom"): ModifierChain => {
  if (position === "static" || position === "relative") return Modifier.css({ position });
  return Modifier.css({ position, "z-index": ZIndex.appBar, [anchor]: "0", "inset-inline-start": "auto", "inset-inline-end": "0" });
};

/**
 * The bar at the top of a page, with the name of the page, a menu button, and actions. Put a Toolbar into it, and give it the colors
 * of the bar with `color: "inherit"`:
 *
 *   AppBar({ position: "sticky", elevateOnScroll: true }, () => Toolbar(() => {
 *     IconButton({ edge: "start", color: "inherit", contentDescription: "Menu", onClick: openMenu }, () => SvgIcon(MENU));
 *     Typography("News", { variant: "h6", as: "h1", modifier: Modifier.weight(1) });
 *     Button({ color: "inherit", href: "/login" }, () => Typography("Log in"));
 *   }));
 *
 * It is a `<header>`. A Scaffold puts it together with a Drawer and the content.
 */
export const AppBar: ContainerWidget<AppBarProps> = (a: AppBarProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("appBar", props) };
  const { position = "fixed", anchor = "top", elevation = 4, hideOnScroll, elevateOnScroll, color } = p;
  useAppBarCss();
  let m = paperModifier({ elevation, square: true, colors: { ...faceOf(p), border: p.colors?.border } })
    .css({ display: "flex", "flex-direction": "column", width: "100%", "box-sizing": "border-box", "flex-shrink": "0" }).then(placeOf(position, anchor)).attr("data-m-app-bar", position);
  // Nothing lies over the page but its shadow.
  if (color === "transparent" && !p.colors?.container) m = m.css({ "background-image": "none" });
  if (hideOnScroll || elevateOnScroll) {
    m = m.then(barScroll(anchor, { hide: hideOnScroll })).transition([createTransition("box-shadow"), createTransition("translate", { duration: "enteringScreen", easing: "easeOut" })].join(", "));
  }
  if (elevateOnScroll) m = m.attr("data-m-rises", "");
  Element(p.as ?? "header", { modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, content);
};
