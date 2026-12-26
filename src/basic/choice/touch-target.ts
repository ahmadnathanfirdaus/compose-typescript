import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";

const useTouchCss = widgetCss("touch-target", [
  "[data-k-touch]{position:relative}",
  `[data-k-touch]::after{content:"";position:absolute;inset:min(0px,calc(50% - 22px))}`,
]);
/** Lets small controls look small while the area that reacts to a finger is still 44px. Call it while composing. */
export const touchTarget = (): ModifierChain => {
  useTouchCss();
  return Modifier.attr("data-k-touch", "");
};
