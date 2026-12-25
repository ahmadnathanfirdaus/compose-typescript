import type { ImageRect, ImageSize } from "../types";
import { chain, cornersOf, invert, scaling, translation, type Matrix } from "./matrix";
import type { CanvasLimits } from "./plan";

export interface DownscaleSteps {
  /** Part of the source that ends up in the output. */
  region: ImageRect;
  /** Sizes of the canvases in between, each at most half the one before. Empty when one draw is enough. */
  sizes: ImageSize[];
  /** From the last canvas in between, or from the source, to the output. */
  matrix: Matrix;
}

const halvings = (scale: number): number => Math.max(0, Math.floor(Math.log2(1 / scale) + 1e-6));

/**
 * Browsers only look at a few source pixels per output pixel, so shrinking a photo ten times in one go makes it grainy.
 * Halving first uses every pixel. Sideways pictures work too: the scale is measured along the axes of the source.
 */
export const downscaleSteps = (source: ImageSize, matrix: Matrix, window: ImageRect, limits: Pick<CanvasLimits, "maxPixels" | "maxSide">): DownscaleSteps => {
  const [a, b, c, d] = matrix;
  const [byWidth, byHeight] = [halvings(Math.hypot(a, b)), halvings(Math.hypot(c, d))];
  const steps = Math.max(byWidth, byHeight);

  // A few pixels extra, so the edge of the output still has neighbors to blend with.
  const margin = 2 ** (steps + 1);
  const corners = cornersOf(invert(matrix), window);
  const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));
  const left = clamp(Math.floor(Math.min(...corners.map((p) => p.x))) - margin, source.width);
  const top = clamp(Math.floor(Math.min(...corners.map((p) => p.y))) - margin, source.height);
  const right = clamp(Math.ceil(Math.max(...corners.map((p) => p.x))) + margin, source.width);
  const bottom = clamp(Math.ceil(Math.max(...corners.map((p) => p.y))) + margin, source.height);
  const region = { x: left, y: top, width: right - left, height: bottom - top };
  if (region.width <= 0 || region.height <= 0) return { region, sizes: [], matrix };

  const sizes: ImageSize[] = [];
  for (let step = 1; step <= steps; step++) {
    const size = {
      width: Math.ceil(region.width / 2 ** Math.min(step, byWidth)),
      height: Math.ceil(region.height / 2 ** Math.min(step, byHeight)),
    };
    // Canvases that would be too large are skipped: the first step then shrinks by more than half.
    if (size.width * size.height <= limits.maxPixels && Math.max(size.width, size.height) <= limits.maxSide) sizes.push(size);
  }
  const last = sizes.at(-1);
  if (!last) return { region, sizes, matrix };
  return { region, sizes, matrix: chain(matrix, translation(region.x, region.y), scaling(region.width / last.width, region.height / last.height)) };
};

/**
 * Very large photos are opened at a fraction of their size, so the full picture is not kept in memory.
 * Leaves at least twice the pixels the output needs. null means: open at full size.
 */
export const reducedDecodeSize = (stored: ImageSize, matrix: Matrix, thresholdPixels: number): ImageSize | null => {
  if (stored.width * stored.height <= thresholdPixels) return null;
  const [a, b, c, d] = matrix;
  const times = Math.max(0, halvings(Math.max(Math.hypot(a, b), Math.hypot(c, d))) - 1);
  if (!times) return null;
  return { width: Math.ceil(stored.width / 2 ** times), height: Math.ceil(stored.height / 2 ** times) };
};
