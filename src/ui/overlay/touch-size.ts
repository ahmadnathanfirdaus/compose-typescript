import { widgetCss } from "../../style/css-registry.ts";

/** Call it while composing something that uses touchSize(). */
export const useTouchCss = widgetCss("touch", ["@media (pointer:coarse){:root{--k-touch:44px}}"]);

/** A height that suits a mouse, and at least 44px where people use their fingers. */
export const touchSize = (px: number): string => `var(--k-touch,${px}px)`;
