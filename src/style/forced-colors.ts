import { Modifier, type ModifierChain } from "./modifier.ts";
import { widgetCss } from "./css-registry.ts";

// A link to the open page is only a choice inside a menu, not in the middle of a text.
const CHOSEN = `:is([aria-selected=true],[role=radio][aria-checked=true],[aria-pressed=true],[aria-current=true],nav [aria-current=page])`;

/**
 * With forced colors, as in the contrast themes of Windows, browsers replace every background. What is chosen then looks
 * like the rest, and bars and dots are gone. Call it while composing something of that kind.
 */
export const useForcedColors = widgetCss("forced-colors", [
  `@media (forced-colors:active){` +
    `${CHOSEN}{forced-color-adjust:none;background:Highlight!important;color:HighlightText!important}` +
    `${CHOSEN} *{color:inherit!important;background-color:transparent!important}` +
    `[data-k-shape]{forced-color-adjust:none}[data-k-shape=rest]{background:GrayText!important}` +
    `[data-k-shape=fill]{background:Highlight!important;color:HighlightText!important}[data-k-on-hand]{forced-color-adjust:none;color:HighlightText!important}[data-k-shape=knob]{background:Canvas!important;outline:1px solid CanvasText}}`,
]);

/** Keeps a shape without text visible: "fill" is the part that counts, "rest" the part around it. */
export const forcedShape = (kind: "fill" | "rest" | "knob"): ModifierChain => {
  useForcedColors();
  return Modifier.attr("data-k-shape", kind);
};
