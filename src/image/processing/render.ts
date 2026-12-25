import type { ImageBackend, Picture, Surface } from "../canvas/backend";
import type { ImageRect } from "../types";
import { downscaleSteps } from "./downscale-steps";
import { chain, scaling, translation, type Matrix } from "./matrix";
import type { CanvasLimits } from "./plan";

/** The browser refused a canvas of this size. The caller plans again with lower limits. */
export class SurfaceTooLarge extends Error {}

export const requireSurface = (backend: ImageBackend, width: number, height: number): Surface => {
  const surface = backend.createSurface({ width, height });
  if (!surface) throw new SurfaceTooLarge();
  return surface;
};

interface RenderOptions {
  source: Picture | Surface;
  target: Surface;
  matrix: Matrix;
  /** Part of the target that may be drawn on. */
  window: ImageRect;
  limits: CanvasLimits;
  signal?: AbortSignal;
}

/** Shrinks in steps and draws the last one in place. Each step frees the one before. */
export const renderPicture = async (backend: ImageBackend, { source, target, matrix, window, limits, signal }: RenderOptions): Promise<void> => {
  const steps = downscaleSteps(source, matrix, window, limits);
  if (steps.region.width <= 0 || steps.region.height <= 0) return;
  let current: Picture | Surface = source;
  let region = steps.region;
  let between: Surface | null = null;
  try {
    for (const { width, height } of steps.sizes) {
      const next = requireSurface(backend, width, height);
      next.draw(current, { region, matrix: chain(scaling(width / region.width, height / region.height), translation(-region.x, -region.y)) });
      between?.release();
      current = between = next;
      region = { x: 0, y: 0, width, height };
      await backend.pause();
      signal?.throwIfAborted();
    }
    const fillsTarget = window.x === 0 && window.y === 0 && window.width === target.width && window.height === target.height;
    target.draw(current, { region, matrix: steps.matrix, clip: fillsTarget ? undefined : window });
  } finally {
    between?.release();
  }
};
