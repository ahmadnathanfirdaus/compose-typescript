import { Modifier, type ModifierChain } from "../../framework.ts";
import { Motion } from "../theme/theme.ts";

const tint = (percent: number) => `inset 0 0 0 999px color-mix(in srgb, currentColor ${percent}%, transparent)`;
const TRANSITION = ["box-shadow", "background-color", "color"].map((what) => `${what} ${Motion.fast} ease-out`).join(", ");

/**
 * Hover, focus, and pressed feedback: a tint of the text color, so it fits any background in both color modes.
 * It is an inset shadow, because that lies above the background and below the content without another element.
 * Pass the shadow of the element, if it has one, so it stays while hovering.
 *
 * To use a color of your own instead: Modifier.hover((m) => m.background(color).shadow("none")).
 */
export const stateLayer = (enabled = true, shadow?: string): ModifierChain => {
  if (!enabled) return Modifier.css({ cursor: "not-allowed" });
  const layer = (percent: number) => (shadow ? `${shadow}, ${tint(percent)}` : tint(percent));
  return Modifier.css({ cursor: "pointer" }).transition(TRANSITION)
    .hover((m) => m.shadow(layer(8))).focus((m) => m.shadow(layer(10))).active((m) => m.shadow(layer(14)));
};
