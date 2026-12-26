import { Element, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { TextStyles } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";

export interface ImageListItemBarDefaults extends Look<"container" | "content", "titleWrap" | "title" | "subtitle" | "actionIcon"> {
  /** "below" is under the picture and not over it. Default: "bottom" */
  position?: "bottom" | "top" | "below";
  /** Default: "end" */
  actionPosition?: "start" | "end";
}
declare module "../look/customize.ts" {
  interface MaterialComponents { imageListItemBar: ImageListItemBarDefaults }
}
export interface ImageListItemBarProps extends WithModifier, ImageListItemBarDefaults {
  /** The name of the picture, on one line. */
  title: string;
  /** A smaller line below it, e.g. who made it. */
  subtitle?: string;
  /** Usually an IconButton. */
  actionIcon?: Content;
}

/** The name of a picture, on a dark bar over it: `ImageListItemBar({ title: "Breakfast", subtitle: "by Ana" })`. */
export const ImageListItemBar = (props: ImageListItemBarProps): void => {
  const p = { ...props, ...lookFor("imageListItemBar", props) };
  const { title, subtitle, actionIcon, position = "bottom", actionPosition = "end", colors = {}, parts = {} } = p;
  const isBelow = position === "below";
  const { container = isBelow ? "transparent" : "rgb(0 0 0/.5)", content = colors.container ? contrastTextOn(colors.container) : isBelow ? "inherit" : "rgb(255 255 255/1)" } = colors;
  let m = Modifier.css({ display: "flex", "align-items": isBelow ? "normal" : "center", "background-color": container, "font-family": TextStyles.body1.fontFamily! }).color(content);
  m = isBelow ? m.css({ position: "relative" }) : m.css({ position: "absolute", "inset-inline": "0", [position]: "0" });
  const line = { "text-overflow": "ellipsis", overflow: "hidden", "white-space": "nowrap" };
  const [start, end] = [actionIcon && actionPosition === "start" ? "0" : isBelow ? "0" : "16px", actionIcon && actionPosition === "end" ? "0" : isBelow ? "0" : "16px"];
  Element("div", { modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, () => {
    const wrap = Modifier.css({ "flex-grow": "1", overflow: "hidden", "padding-top": isBelow ? "6px" : "12px", "padding-bottom": "12px", "padding-inline": `${start} ${end}` });
    Element("div", { modifier: wrap.overrideWith(parts.titleWrap) }, () => {
      Element("div", { modifier: Modifier.css({ ...line, "font-size": "1rem", "line-height": "24px" }).overrideWith(parts.title), text: title });
      if (subtitle) Element("div", { modifier: Modifier.css({ ...line, "font-size": "0.75rem", "line-height": "1" }).overrideWith(parts.subtitle), text: subtitle });
    });
    if (actionIcon) Element("div", { modifier: (actionPosition === "start" ? Modifier.css({ order: "-1" }) : Modifier).overrideWith(parts.actionIcon) }, actionIcon);
  });
};
