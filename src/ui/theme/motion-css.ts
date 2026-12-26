import { widgetCss } from "../../framework.ts";

/** Call it while composing something with a data-k-motion attribute. Nothing moves for people who asked for less motion. */
export const useMotionCss = widgetCss("motion", [
  "@keyframes k-enter{from{opacity:0;translate:0 8px}}", "@keyframes k-pulse{50%{opacity:.5}}", "@keyframes k-spin{to{rotate:360deg}}",
  "@media (prefers-reduced-motion:no-preference){[data-k-motion=enter]{animation:k-enter var(--ui-motion-medium) var(--ui-motion-standard)}" +
    "[data-k-motion=pulse]{animation:k-pulse 1.6s ease-in-out infinite}[data-k-motion=spin]{animation:k-spin .8s linear infinite}}",
]);
