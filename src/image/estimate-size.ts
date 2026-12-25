import { ImageError } from "./image-error";
import { IMAGE_PRESETS, type ImagePresetName } from "./presets";
import { unchangedEstimate, type SizeEstimate } from "./processing/size-estimate";
import { workKind } from "./processing/work-kind";
import { readImageInfo } from "./read-image-info";
import type { ProcessImageOptions } from "./types";
import { pageCanvasLimits, runImageJob, type JobRunner } from "./worker/job-runner";

export interface EstimateOptions<K extends string> {
  /** Settings to compare. Default `IMAGE_PRESETS`. */
  choices?: Record<K, ProcessImageOptions>;
  signal?: AbortSignal;
}

export const createSizeEstimator = (runJob: JobRunner) =>
  async <K extends string = ImagePresetName>(file: Blob, options: EstimateOptions<K> = {}): Promise<Record<K, SizeEstimate>> => {
    const { signal, choices = IMAGE_PRESETS as unknown as Record<K, ProcessImageOptions> } = options;
    signal?.throwIfAborted();
    const info = await readImageInfo(file);
    if (!info) throw new ImageError("unsupported");
    const names = Object.keys(choices) as K[];
    const settings = names.map((name) => choices[name]);
    const estimates = settings.some((choice) => workKind(info, file.size, choice) === "render")
      ? await runJob({ kind: "estimate", file, info, choices: settings, limits: pageCanvasLimits() }, { signal })
      : settings.map(() => unchangedEstimate(info, file.size));
    return Object.fromEntries(names.map((name, i) => [name, estimates[i]])) as Record<K, SizeEstimate>;
  };

/**
 * About how large the result of each choice would be, without making it: only a sample is encoded.
 * Good enough for "about 1.2 MB". Small results are encoded completely, so those are exact.
 */
export const estimateSize = createSizeEstimator((job, hooks) => runImageJob(job, hooks));
