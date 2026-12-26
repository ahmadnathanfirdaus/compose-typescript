import { Modifier, widgetCss, type ModifierChain } from "../../framework.ts";

const useEdgeCss = widgetCss("material-edge", ["@media (forced-colors:active){[data-m-edge]:not(:focus-visible){outline:1px solid CanvasText;outline-offset:-1px}}"]);
/** Internal: for what is only told apart by its color or its shadow. Contrast themes take both away, and then a line shows where it is. */
export const forcedEdge = (): ModifierChain => {
  useEdgeCss();
  return Modifier.attr("data-m-edge", "");
};
