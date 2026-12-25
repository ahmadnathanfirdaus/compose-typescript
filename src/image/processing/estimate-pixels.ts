import type { Surface } from "../canvas/backend";
import { ImageError } from "../image-error";
import type { ImageInfo, ProcessImageOptions } from "../types";
import { encodeSurface } from "./encoder";
import { chain, translation, type Matrix } from "./matrix";
import { openPicture, type OpenedPicture } from "./open-picture";
import { wantedFormat } from "./output-format";
import { planImage } from "./plan";
import { backgroundFor, checkOptions, matrixForPicture, startQuality, type PixelContext } from "./process-pixels";
import { renderPicture, requireSurface, SurfaceTooLarge } from "./render";
import { sampleTiles, scaleSample, SMALL_OUTPUT_PIXELS } from "./sample-tiles";
import { unchangedEstimate, type SizeEstimate } from "./size-estimate";
import { mayKeepOriginal, workKind } from "./work-kind";

/** Opens the picture once and encodes a small sample for each choice. */
export const estimatePixels = async (file: Blob, info: ImageInfo, choices: ProcessImageOptions[], context: PixelContext): Promise<SizeEstimate[]> => {
  const { backend, limits, signal } = context;
  choices.forEach(checkOptions);
  if (!backend.returnsRealPixels()) throw new ImageError("blocked");
  const rendered = choices.filter((options) => workKind(info, file.size, options) === "render");
  if (!rendered.length) return choices.map(() => unchangedEstimate(info, file.size));

  // Opened for the choice that needs the most pixels.
  const opened = await openPicture(backend, file, info, limits, (stored, orientation) =>
    rendered.map((options) => planImage(stored, orientation, options, limits).matrix).reduce((a, b) => (scaleOf(a) >= scaleOf(b) ? a : b)));
  try {
    const results: SizeEstimate[] = [];
    for (const options of choices) {
      signal?.throwIfAborted();
      results.push(rendered.includes(options) ? await estimateOne(file, info, options, opened, context) : unchangedEstimate(info, file.size));
      context.onProgress?.(results.length / choices.length);
    }
    return results;
  } catch (error) {
    throw error instanceof SurfaceTooLarge ? new ImageError("too-large", { cause: error }) : error;
  } finally {
    opened.picture.close();
  }
};

const scaleOf = ([a, b, c, d]: Matrix) => Math.abs(a * d - b * c);

const estimateOne = async (file: Blob, info: ImageInfo, options: ProcessImageOptions, opened: OpenedPicture, context: PixelContext): Promise<SizeEstimate> => {
  const { backend, limits, signal } = context;
  const plan = planImage(opened.stored, opened.orientation, options, limits);
  const { output } = plan;
  const whole = output.width * output.height <= SMALL_OUTPUT_PIXELS;
  const sheet = whole ? { ...output, tiles: [{ from: { x: 0, y: 0, ...output }, x: 0, y: 0 }] } : sampleTiles(output);
  const wanted = wantedFormat(info, options.format);
  const background = backgroundFor(options, wanted);
  const matrix = matrixForPicture(plan, opened.stored, opened.picture);
  let surface: Surface | null = null;
  try {
    surface = requireSurface(backend, sheet.width, sheet.height);
    if (background) surface.fill(background);
    for (const { from, x, y } of sheet.tiles) {
      // The tile shows the overlap with the picture; the rest stays empty, as in the real result.
      const left = Math.max(from.x, plan.window.x);
      const top = Math.max(from.y, plan.window.y);
      const width = Math.min(from.x + from.width, plan.window.x + plan.window.width) - left;
      const height = Math.min(from.y + from.height, plan.window.y + plan.window.height) - top;
      if (width <= 0 || height <= 0) continue;
      await renderPicture(backend, {
        source: opened.picture, target: surface, matrix: chain(translation(x - from.x, y - from.y), matrix),
        window: { x: left - from.x + x, y: top - from.y + y, width, height }, limits, signal,
      });
    }
    const { blob, type } = await encodeSurface(backend, surface, wanted, startQuality(options), !background && (info.hasAlpha || plan.uncovered));
    let bytes = whole ? blob.size : scaleSample(blob.size, type, sheet, output);
    if (options.targetBytes !== undefined) bytes = Math.min(bytes, options.targetBytes);
    if (bytes >= file.size && mayKeepOriginal(info, options)) return unchangedEstimate(info, file.size);
    return { bytes, ...output, type };
  } finally {
    surface?.release();
  }
};
