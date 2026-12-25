import type { ImageBackend } from "../canvas/backend";
import { estimatePixels } from "../processing/estimate-pixels";
import { processPixels } from "../processing/process-pixels";
import type { ProcessImageHooks } from "../types";
import type { ImageJob, JobResult } from "./messages";

export const runJob = <J extends ImageJob>(job: J, backend: ImageBackend, hooks: ProcessImageHooks): Promise<JobResult<J>> => {
  const context = { ...hooks, backend, limits: job.limits };
  return (job.kind === "process"
    ? processPixels(job.file, job.info, job.options, context)
    : estimatePixels(job.file, job.info, job.choices, context)) as Promise<JobResult<J>>;
};
