import { Modifier, px, widgetCss, type ModifierChain, type Size } from "../../framework.ts";

const useFreeSideCss = widgetCss("free-side", [
  "[data-k-free=end],[data-k-free=start]:dir(rtl){--k-corners:0 var(--k-corner) var(--k-corner) 0}",
  "[data-k-free=start],[data-k-free=end]:dir(rtl){--k-corners:var(--k-corner) 0 0 var(--k-corner)}",
]);
/** For a panel at the side of the screen: round only where it does not touch the edge. Call it while composing. */
export const roundOnFreeSide = (free: "start" | "end", corner: Size): ModifierChain => {
  useFreeSideCss();
  return Modifier.attr("data-k-free", free).css({ "--k-corner": px(corner), "border-radius": "var(--k-corners)" });
};
