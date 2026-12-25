import { widgetCss } from "../../style/css-registry.ts";

/** Parts that go away when the player itself is narrow, whatever the size of the screen, and the focus ring of menus. */
export const usePlayerCss = widgetCss("media-player", [
  "[data-k-media-player]{container-type:inline-size}",
  "@container (max-width:519px){[data-k-media-wide]{display:none}}",
  "@container (max-width:239px){[data-k-media-tight]{display:none}}",
  "[data-k-media-select]:has(:focus-visible){outline:2px solid currentColor;outline-offset:-4px}",
  "@container (max-width:359px){[data-k-media-extra]{display:none}}",
  // Short waits do not need a spinner, so it comes in late.
  "@keyframes k-media-late{from{opacity:0}}[data-k-media-late]{animation:k-media-late .2s .4s both}",
]);
