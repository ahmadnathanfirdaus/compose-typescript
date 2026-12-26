import { fadeIn, fadeOut, slideIn, slideOut, type ModifierChain, type PhysicalSide, type PopupMotion, type Size } from "../../framework.ts";
import { contentOn } from "./content-on.ts";
import { lookModifier, type Look } from "../look/customize.ts";
import { floating } from "../look/relief.ts";
import { edgeOf } from "../theme/color-from-accent.ts";
import { Elevation, Shapes, Sizes } from "../theme/theme.ts";
import { themeSpeed } from "./theme-speed.ts";

/** `edge` is the side below it. */
export type FloatingColors = "container" | "content" | "edge" | "border";

/** Whatever lies above the page for a while, with what somebody wants differently. Another container brings a text color and a side that fit. */
export const floatingLook = (look: Look<FloatingColors, string>, padding: Size = 0, shape: Size = Shapes.medium): ModifierChain => {
  const { container, content, edge, border } = look.colors ?? {};
  let m = floating(container, shape).padding(padding);
  if (content ?? container) m = m.color(content ?? contentOn(container!));
  if (edge ?? container) m = m.shadow(`0 ${Sizes.edge} 0 ${edge ?? edgeOf(container!)}, ${Elevation.level4}`);
  if (border) m = m.border(1, border);
  return m.overrideWith(lookModifier(look));
};

const OFFSET = 8;
const towardAnchor = (side: PhysicalSide) => () =>
  ({ x: side === "left" ? -OFFSET : side === "right" ? OFFSET : 0, y: side === "top" ? -OFFSET : side === "bottom" ? OFFSET : 0 });

/** Fades and comes a little closer to what it belongs to. */
export const floatingMotion = {
  enter: (side) => fadeIn().plus(slideIn(towardAnchor(side))),
  exit: (side) => fadeOut().plus(slideOut(towardAnchor(side))),
  animationSpec: themeSpeed("fast"),
} satisfies PopupMotion;
