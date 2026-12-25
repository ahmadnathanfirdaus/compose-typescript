import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";

const tint = (percent: number) => `inset 0 0 0 999px color-mix(in srgb, currentColor ${percent}%, transparent)`;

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
  return Modifier.css({ cursor: "pointer" }).transition(`box-shadow 120ms ease, background-color 120ms ease, color 120ms ease`)
    .hover((m) => m.shadow(layer(8))).focus((m) => m.shadow(layer(10))).active((m) => m.shadow(layer(14)));
};

const useTouchCss = widgetCss("touch-target", [
  "[data-k-touch]{position:relative}",
  `[data-k-touch]::after{content:"";position:absolute;inset:min(0px,calc(50% - 22px))}`,
]);
/** Lets small controls look small while the area that reacts to a finger is still 44px. Call it while composing. */
export const touchTarget = (): ModifierChain => {
  useTouchCss();
  return Modifier.attr("data-k-touch", "");
};
