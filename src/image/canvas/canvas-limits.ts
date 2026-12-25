import type { CanvasLimits } from "../processing/plan";

/** iPads say they are Macs. The touch screen gives them away. */
const isAppleMobile = ({ userAgent, maxTouchPoints }: Pick<Navigator, "userAgent" | "maxTouchPoints">): boolean =>
  /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);

/** Safari on iPhone and iPad gives an empty canvas above 4096 x 4096 pixels. Others are limited by memory. */
export const canvasLimitsFor = (navigator: Pick<Navigator, "userAgent" | "maxTouchPoints">): CanvasLimits =>
  isAppleMobile(navigator)
    ? { maxPixels: 4096 * 4096, maxSide: 16_384, maxSourcePixels: 120_000_000 }
    : { maxPixels: 100_000_000, maxSide: 16_384, maxSourcePixels: 270_000_000 };

/** Used when a browser turns out not to hold the canvas we expected. */
export const SAFE_LIMITS: Pick<CanvasLimits, "maxPixels" | "maxSide"> = { maxPixels: 4096 * 4096, maxSide: 8192 };
