import { Element, type Content, type ModifierChain, type WithTag } from "../../framework.ts";
import { splitArgs } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import { overlayOf, type Elevation } from "../theme/shadows.ts";
import { Colors, createTransition, Shadows, Shape } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";

export type PaperVariant = "elevation" | "outlined";
export interface PaperDefaults extends Look<"container" | "content" | "border"> {
  /** "outlined" has a line around it and no shadow. Default: "elevation" */
  variant?: PaperVariant;
  /** How far it is above the page, 0 to 24. In dark mode it gets lighter with its height. Default: 1 */
  elevation?: Elevation;
  /** No round corners. */
  square?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { paper: PaperDefaults }
}
export interface PaperProps extends WithTag, PaperDefaults {}
interface PaperWidget {
  (props: PaperProps, content?: Content): void;
  (content: Content): void;
}

/** Internal: the look of paper at some height, for whatever else is made of it, such as dialogs, menus, and app bars. */
export const paperModifier = ({ variant = "elevation", elevation = 1, square, colors = {} }: PaperDefaults): ModifierChain => {
  const { container = Colors.backgroundPaper, content = colors.container ? contrastTextOn(colors.container) : Colors.textPrimary } = colors;
  const line = colors.border ?? (variant === "outlined" ? Colors.divider : undefined);
  const height = variant === "elevation" ? elevation : 0;
  const white = overlayOf(height) && `light-dark(transparent,rgb(255 255 255/${overlayOf(height)}%))`;
  let m = forcedEdge().css({ "background-color": container }).color(content).shadow(Shadows[height]).transition(createTransition("box-shadow"));
  // On top of any color, as light would be.
  if (white) m = m.css({ "background-image": `linear-gradient(${white},${white})` });
  if (line) m = m.border(1, line);
  return square ? m : m.borderRadius(Shape.borderRadius);
};

/** A sheet that lies above the page and holds other things. */
export const Paper: PaperWidget = (a: PaperProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("paper", props) };
  Element(p.as ?? "div", { modifier: paperModifier(p).overrideWith(lookModifier(p)).overrideWith(p.modifier) }, content);
};
