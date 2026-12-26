import { fadeIn, fadeOut, slideIn, slideOut, Modifier, type PhysicalSide, type PopupMotion } from "../../framework.ts";
import { Colors, Shapes } from "../theme/theme.ts";
import { themeSpeed } from "./theme-speed.ts";

/** Colors and shadow of everything that floats next to something. */
export const floating = Modifier.color(Colors.onSurface).background(Colors.surface).border(1, Colors.outline).borderRadius(Shapes.medium)
  .shadow("0 12px 32px rgb(0 0 0 / 0.16)");

const OFFSET = 8;
const towardAnchor = (side: PhysicalSide) => () =>
  ({ x: side === "left" ? -OFFSET : side === "right" ? OFFSET : 0, y: side === "top" ? -OFFSET : side === "bottom" ? OFFSET : 0 });

/** Fades and comes a little closer to what it belongs to. */
export const floatingMotion = {
  enter: (side) => fadeIn().plus(slideIn(towardAnchor(side))),
  exit: (side) => fadeOut().plus(slideOut(towardAnchor(side))),
  animationSpec: themeSpeed("fast"),
} satisfies PopupMotion;
