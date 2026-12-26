import { useForcedColors } from "../../style/forced-colors.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";

// In the lowest layer: as an atomic class, "padding" could win from the "padding-left" of the look on top of it.
const usePressableCss = widgetCss("pressable", [
  "[data-k-press]{padding:0;border:0;background:none;text-align:start;text-decoration:none}",
]);
/** Takes away what browsers give a button or link. Call it while composing. */
export const pressReset = (): ModifierChain => {
  usePressableCss();
  useForcedColors();
  return Modifier.attr("data-k-press", "");
};
