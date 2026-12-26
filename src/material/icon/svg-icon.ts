import { Element, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { textColorOf, type ColorName } from "../theme/color-roles.ts";
import { Colors, createTransition } from "../theme/theme.ts";

export type SvgIconSize = "inherit" | "small" | "medium" | "large";
export interface SvgIconDefaults extends Pick<Look<"content">, "colors"> {
  /** 20, 24, or 35px, or "inherit" for that of the text around it. Default: "medium", or what the component around it says */
  fontSize?: SvgIconSize;
  /** Default: "inherit" */
  color?: "inherit" | "action" | "disabled" | ColorName | (string & {});
}
declare module "../look/customize.ts" {
  interface MaterialComponents { svgIcon: SvgIconDefaults }
}
export interface SvgIconProps extends WithModifier, SvgIconDefaults {
  /** Name for screen readers. Without one they skip the icon, which is right next to words that say the same. */
  titleAccess?: string;
  /** Default: "0 0 24 24" */
  viewBox?: string;
}

/** Internal: a component with icons of a size of its own sets this on the element around them: `Modifier.css({ [ICON_SIZE]: "20px" })`. */
export const ICON_SIZE = "--m-icon-size";
const SIZES = { inherit: "inherit", small: "1.25rem", medium: "1.5rem", large: "2.1875rem" };

const colorOf = (color: string): string => (color === "action" ? Colors.actionActive : color === "disabled" ? Colors.actionDisabled : textColorOf(color));

/**
 * An icon that takes the color of the text around it: `SvgIcon("M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z")`. Instead of a path it takes the
 * content of an `<svg>`.
 */
export const SvgIcon = (icon: string | Content, props: SvgIconProps = {}): void => {
  const p = { ...props, ...lookFor("svgIcon", props) };
  const { fontSize, titleAccess: title } = p;
  const color = p.colors?.content ?? (p.color && colorOf(p.color));
  let m = Modifier.css({
    // In Safari, something as narrow as its content would make it 0 wide otherwise.
    width: "1em", height: "1em", "max-width": "none", display: "inline-block", "flex-shrink": "0", fill: "currentColor", "user-select": "none", "-webkit-user-select": "none",
    "font-size": fontSize ? SIZES[fontSize] : `var(${ICON_SIZE},${SIZES.medium})`,
  }).transition(createTransition("fill", { duration: "shorter" }));
  if (color && color !== "inherit") m = m.color(color);
  Element("svg", {
    modifier: m.overrideWith(p.modifier), attrs: { viewBox: p.viewBox ?? "0 0 24 24", focusable: "false", ...(title ? { role: "img" } : { "aria-hidden": "true" }) },
  }, () => {
    if (title) Element("title", { text: title });
    if (typeof icon === "string") Element("path", { attrs: { d: icon } });
    else icon();
  });
};

/** An icon with a name, for a file of icons: `export const HomeIcon = createSvgIcon("M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z")`. */
export const createSvgIcon = (icon: string | Content) => (props?: SvgIconProps): void => SvgIcon(icon, props);
