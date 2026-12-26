import { fadeIn, fadeOut, scaleIn, scaleOut, type PhysicalSide, type PopupAlign, type PopupMotion, type PopupSide } from "../../framework.ts";
import { durationForHeight, motionFor } from "../transitions/theme-motion.ts";

/** The side of the element, and which edges line up. "start" and "end" follow the reading direction. */
export type PopoverPlacement = PopupSide | `${PopupSide}-${"start" | "end"}`;
/** Internal: the two halves of it. */
export const partsOf = (placement: PopoverPlacement): { side: PopupSide; align: PopupAlign } => {
  const [side, align = "center"] = placement.split("-") as [PopupSide, PopupAlign?];
  return { side, align };
};

const SMALL = 0.75;
const OPPOSITE: Record<PhysicalSide, string> = { top: "bottom", bottom: "top", left: "right", right: "left" };
const originOf = (side: PhysicalSide, align: PopupAlign): string => {
  const across = side === "top" || side === "bottom" ? { start: "left", center: "center", end: "right" } : { start: "top", center: "center", end: "bottom" };
  return `${OPPOSITE[side]} ${across[align]}`;
};
/** Internal: how menus and popovers come and go. They grow out of what they belong to, and longer ones take longer. */
export const growFromAnchor = (align: PopupAlign = "start"): PopupMotion => ({
  enter: (side) => fadeIn().plus(scaleIn({ initialScale: SMALL, transformOrigin: originOf(side, align) })),
  exit: (side) => fadeOut().plus(scaleOut({ targetScale: SMALL, transformOrigin: originOf(side, align) })),
  animationSpec: (element) => motionFor({ timeout: durationForHeight(element.clientHeight) }, "enter", "enteringScreen")(element),
});
