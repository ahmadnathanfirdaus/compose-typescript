import { ImageError } from "./image-error";
import { fileNameFor, mimeOf } from "./mime-types";
import { workKind } from "./processing/work-kind";
import { readImageInfo } from "./read-image-info";
import { removeMetadata } from "./remove-metadata";
import type { ProcessedImage, ProcessImageHooks, ProcessImageOptions } from "./types";
import { pageCanvasLimits, runImageJob, type JobRunner } from "./worker/job-runner";

export const createImageProcessor = (runJob: JobRunner) =>
  async (file: Blob, options: ProcessImageOptions & ProcessImageHooks = {}): Promise<ProcessedImage> => {
    const { signal, onProgress, ...wishes } = options;
    signal?.throwIfAborted();
    const info = await readImageInfo(file);
    if (!info) throw new ImageError("unsupported");
    const before = { type: info.type, width: info.width, height: info.height, bytes: file.size };

    const kind = workKind(info, file.size, wishes);
    if (kind !== "render") {
      const cleaned = await removeMetadata(file);
      signal?.throwIfAborted();
      onProgress?.(1);
      return {
        file: cleaned, before, after: { ...before, bytes: cleaned.size },
        applied: ["metadata-removed"], notes: kind === "animated" ? ["animation-kept"] : [], quality: null,
      };
    }

    const { blob, type, width, height, applied, notes, quality } =
      await runJob({ kind: "process", file, info, options: wishes, limits: pageCanvasLimits() }, { signal, onProgress });
    const original = file instanceof File ? file : null;
    const result = new File([blob], fileNameFor(original?.name, type), { type: mimeOf(type), lastModified: original?.lastModified });
    return { file: result, before, after: { type, width, height, bytes: result.size }, applied, notes, quality };
  };

/**
 * Resizes, crops, turns, converts, and compresses a picture in a background worker.
 * Without options only the private metadata goes. Location, camera, and time never end up in the result.
 */
export const processImage = createImageProcessor((job, hooks) => runImageJob(job, hooks));
