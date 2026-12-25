import { SAFE_LIMITS } from "../canvas/canvas-limits";
import type { ImageBackend, Picture, Surface } from "../canvas/backend";
import { ImageError } from "../image-error";
import { stripImage } from "../remove-metadata";
import type { ImageChange, ImageInfo, ImageNote, ImageSize, ImageType, ProcessImageHooks, ProcessImageOptions } from "../types";
import { encodeSurface, type Encoded } from "./encoder";
import { chain, scaling } from "./matrix";
import { openPicture } from "./open-picture";
import { wantedFormat } from "./output-format";
import { planImage, type CanvasLimits, type ImagePlan } from "./plan";
import { renderPicture, requireSurface, SurfaceTooLarge } from "./render";
import { searchTargetSize } from "./target-size";
import { mayKeepOriginal } from "./work-kind";

/** Plain data, so it can cross from the worker to the page. */
export interface ProcessedPixels extends ImageSize {
  blob: Blob;
  type: ImageType;
  applied: ImageChange[];
  notes: ImageNote[];
  quality: number | null;
}

export interface PixelContext extends ProcessImageHooks {
  backend: ImageBackend;
  limits: CanvasLimits;
}

const DEFAULT_QUALITY = 0.82;
const DEFAULT_TARGET_QUALITY = 0.9;
const DEFAULT_MIN_QUALITY = 0.5;
/** Shortest side `targetBytes` may shrink a picture to. */
const MIN_SIDE = 32;

/** Highest quality to use: `targetBytes` starts there and goes down. */
export const startQuality = ({ quality, targetBytes }: ProcessImageOptions): number =>
  quality ?? (targetBytes === undefined ? DEFAULT_QUALITY : DEFAULT_TARGET_QUALITY);

/** Color painted under the picture, or null to leave empty parts transparent. */
export const backgroundFor = (options: ProcessImageOptions, type: ImageType): string | null =>
  options.background ?? (type === "jpeg" ? "#ffffff" : null);

/** Transforms from the stored size to the picture as it was opened, which may be smaller. */
export const matrixForPicture = (plan: ImagePlan, stored: ImageSize, picture: Picture) =>
  chain(plan.matrix, scaling(stored.width / picture.width, stored.height / picture.height));

export const checkOptions = ({ quality, minQuality, targetBytes }: ProcessImageOptions) => {
  for (const [name, value] of Object.entries({ quality, minQuality })) {
    if (value !== undefined && !(value >= 0 && value <= 1)) throw new RangeError(`${name} has to be between 0 and 1, not ${value}.`);
  }
  if (targetBytes !== undefined && !(targetBytes > 0)) throw new RangeError("targetBytes has to be above 0.");
};

/** Decodes, draws, and encodes. The same code runs in the worker and, without worker support, on the page. */
export const processPixels = async (file: Blob, info: ImageInfo, options: ProcessImageOptions, context: PixelContext): Promise<ProcessedPixels> => {
  const { backend, signal, onProgress } = context;
  checkOptions(options);
  if (!backend.returnsRealPixels()) throw new ImageError("blocked");
  signal?.throwIfAborted();
  onProgress?.(0.05);

  let { limits } = context;
  const opened = await openPicture(backend, file, info, limits, (stored, orientation) => planImage(stored, orientation, options, limits).matrix);
  let base: Surface | null = null;
  try {
    signal?.throwIfAborted();
    onProgress?.(0.35);
    const wanted = wantedFormat(info, options.format);
    const background = backgroundFor(options, wanted);
    const draw = async () => {
      const plan = planImage(opened.stored, opened.orientation, options, limits);
      const surface = requireSurface(backend, plan.output.width, plan.output.height);
      try {
        if (background) surface.fill(background);
        const matrix = matrixForPicture(plan, opened.stored, opened.picture);
        await renderPicture(backend, { source: opened.picture, target: surface, matrix, window: plan.window, limits, signal });
      } catch (error) {
        surface.release();
        throw error;
      }
      return { plan, surface };
    };
    const drawn = await draw().catch((error) => {
      if (!(error instanceof SurfaceTooLarge)) throw error;
      limits = { ...limits, maxPixels: Math.min(limits.maxPixels, SAFE_LIMITS.maxPixels), maxSide: Math.min(limits.maxSide, SAFE_LIMITS.maxSide) };
      return draw();
    });
    base = drawn.surface;
    // The decoded photo is the largest thing in memory, and is not needed for encoding.
    opened.picture.close();
    await backend.pause();
    signal?.throwIfAborted();
    onProgress?.(0.55);

    const result = await encode(file, info, options, { ...context, limits }, base, drawn.plan, wanted, !background && (info.hasAlpha || drawn.plan.uncovered));
    onProgress?.(1);
    return result;
  } catch (error) {
    throw error instanceof SurfaceTooLarge ? new ImageError("too-large", { cause: error }) : error;
  } finally {
    base?.release();
    opened.picture.close();
  }
};

const encode = async (
  file: Blob, info: ImageInfo, options: ProcessImageOptions, { backend, limits, signal, onProgress }: PixelContext,
  base: Surface, plan: ImagePlan, wanted: ReturnType<typeof wantedFormat>, mayBeTransparent: boolean,
): Promise<ProcessedPixels> => {
  const { targetBytes } = options;
  const quality = startQuality(options);
  const notes: ImageNote[] = [];
  let best: Encoded & { width: number; height: number; quality: number };

  if (targetBytes === undefined) {
    best = { ...(await encodeSurface(backend, base, wanted, quality, mayBeTransparent)), width: base.width, height: base.height, quality };
  } else {
    const smaller: { scale: number; surface: Surface | null } = { scale: 1, surface: null };
    let attempts = 0;
    try {
      const found = await searchTargetSize({
        targetBytes, maxQuality: quality, minQuality: options.minQuality ?? DEFAULT_MIN_QUALITY,
        minScale: Math.min(1, MIN_SIDE / Math.min(base.width, base.height)),
      }, async (attempt) => {
        signal?.throwIfAborted();
        if (attempt.scale !== 1 && smaller.scale !== attempt.scale) {
          smaller.surface?.release();
          smaller.surface = await scaleSurface(backend, base, attempt.scale, limits, signal);
          smaller.scale = attempt.scale;
        }
        const surface = attempt.scale === 1 ? base : smaller.surface!;
        const encoded = await encodeSurface(backend, surface, wanted, attempt.quality, mayBeTransparent);
        onProgress?.(0.55 + 0.4 * (1 - 0.75 ** ++attempts));
        await backend.pause();
        return { ...encoded, bytes: encoded.blob.size, lossless: encoded.type === "png", width: surface.width, height: surface.height };
      });
      best = { ...found.result, quality: found.attempt.quality };
      if (!found.reached) notes.push("target-missed");
    } finally {
      smaller.surface?.release();
    }
  }
  signal?.throwIfAborted();

  if (best.type !== wanted) notes.push("format-fallback");
  const resized = best.width !== base.width || best.height !== base.height;
  if (mayKeepOriginal(info, options)) {
    const original = await stripImage(file, true);
    if (original.size <= best.blob.size) {
      const missed: ImageNote[] = targetBytes !== undefined && original.size > targetBytes ? ["target-missed"] : [];
      return {
        blob: original, type: info.type, width: info.width, height: info.height,
        applied: ["metadata-removed"], notes: ["original-kept", ...missed], quality: null,
      };
    }
  }
  if (plan.limited) notes.push("size-limited");
  const applied: ImageChange[] = [...plan.changes];
  if (resized && !applied.includes("resized")) applied.push("resized");
  if (best.type !== info.type) applied.push("converted");
  if (best.type !== "png") applied.push("compressed");
  applied.push("metadata-removed");
  return { blob: best.blob, type: best.type, width: best.width, height: best.height, applied, notes, quality: best.type === "png" ? null : best.quality };
};

const scaleSurface = async (backend: ImageBackend, base: Surface, scale: number, limits: CanvasLimits, signal?: AbortSignal): Promise<Surface> => {
  const width = Math.max(1, Math.round(base.width * scale));
  const height = Math.max(1, Math.round(base.height * scale));
  const surface = requireSurface(backend, width, height);
  try {
    await renderPicture(backend, {
      source: base, target: surface, matrix: scaling(width / base.width, height / base.height), window: { x: 0, y: 0, width, height }, limits, signal,
    });
    return surface;
  } catch (error) {
    surface.release();
    throw error;
  }
};
