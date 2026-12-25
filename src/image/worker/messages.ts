import type { ImageErrorKind } from "../image-error";
import type { SizeEstimate } from "../processing/size-estimate";
import type { CanvasLimits } from "../processing/plan";
import type { ProcessedPixels } from "../processing/process-pixels";
import type { ImageInfo, ProcessImageOptions } from "../types";

interface JobInput {
  file: Blob;
  info: ImageInfo;
  limits: CanvasLimits;
}
export interface ProcessJob extends JobInput {
  kind: "process";
  options: ProcessImageOptions;
}
export interface EstimateJob extends JobInput {
  kind: "estimate";
  choices: ProcessImageOptions[];
}
export type ImageJob = ProcessJob | EstimateJob;
export type JobResult<J extends ImageJob> = J extends ProcessJob ? ProcessedPixels : SizeEstimate[];

export type ToWorker = { type: "run"; id: number; job: ImageJob } | { type: "cancel"; id: number };

/** Errors lose their class on the way, so only what is needed to rebuild them is sent. */
export interface PlainError {
  kind: ImageErrorKind | "range" | "other";
  message: string;
}
export type FromWorker =
  | { type: "ready"; supported: boolean }
  | { type: "progress"; id: number; fraction: number }
  | { type: "done"; id: number; result: ProcessedPixels | SizeEstimate[] }
  | { type: "failed"; id: number; error: PlainError };
