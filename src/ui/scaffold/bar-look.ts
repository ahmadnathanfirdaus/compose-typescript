import { barScroll, widgetCss, Modifier, type BarScrollOptions, type ModifierChain } from "../../framework.ts";
import { contentOn } from "../overlay/content-on.ts";
import { Colors, Elevation, Motion } from "../theme/theme.ts";

interface BarColors {
  color?: string;
  contentColor?: string;
  colors?: { readonly container?: string; readonly content?: string };
}
/** The older options `color` and `contentColor` of one bar win over what a theme says about all of them. */
export const containerOf = (p: BarColors, usual: string): string => p.color ?? p.colors?.container ?? usual;
export const barColors = (p: BarColors, usual: string): ModifierChain => {
  const container = containerOf(p, usual);
  return Modifier.background(container).color(p.contentColor ?? p.colors?.content ?? (container === usual ? Colors.onSurface : contentOn(container)));
};

const useRisesCss = widgetCss("bar-rises", [
  `@keyframes k-bar-below{from{box-shadow:${Elevation.level3}}to{box-shadow:0 0 0 transparent}}`,
  // Without scrolling there is no timeline, and the bar lies flat.
  "@supports (animation-timeline:scroll()){[data-k-rises]{animation:k-bar-below linear both;animation-timeline:scroll(nearest);animation-range:calc(100% - 32px) 100%}}",
]);
/** A bar at the bottom lies flat, and only stands above the page while there is more of it below the bar. Call it while composing. */
export const risesOverContent = (): ModifierChain => {
  useRisesCss();
  return Modifier.attr("data-k-rises", "");
};

/** The look of a bar follows a scroll timeline, and it moves at the speed of the theme. Call it while composing. */
export const scrollsWith = (side: "top" | "bottom", options: Pick<BarScrollOptions, "hide" | "threshold">): ModifierChain =>
  barScroll(side, { ...options, hasTimeline: true, duration: Motion.medium, easing: Motion.standard });
