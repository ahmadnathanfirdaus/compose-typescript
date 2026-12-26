import { widgetCss } from "../../style/css-registry.ts";
import { Modifier } from "../../style/modifier.ts";

/**
 * Takes away what browsers draw around popovers and buttons. It is in the lowest layer, so every modifier wins over it,
 * also one for a single side such as padding({ top: 4 }).
 */
export const usePlainCss = widgetCss("plain-overlay", [
  "[data-k-plain]{border:0;padding:0;background:none;color:inherit;text-align:start}",
  "[data-k-plain]:not(button):focus-visible{outline:none}",
  // The page behind a dialog does not scroll, so what is higher than the screen has to scroll in here.
  "[data-k-panel]{max-width:100%;max-height:calc(100dvh - var(--k-keyboard,0px));overflow:auto}",
]);
/** Popups only have the focus themselves when nothing inside can have it, so they show no ring. */
export const plain = Modifier.attr("data-k-plain", "");
export const plainPanel = Modifier.attr("data-k-panel", "");
