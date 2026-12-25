import { canvasLimitsFor } from "../canvas/canvas-limits";
import { ImageError } from "../image-error";
import type { ImageInfo, ProcessImageHooks } from "../types";
import { createJobQueue, type JobQueue } from "./job-queue";
import type { ImageJob, JobResult } from "./messages";
import { createWorkerClient, WorkerUnavailable, type WorkerClient } from "./worker-client";

export type JobRunner = <J extends ImageJob>(job: J, hooks: ProcessImageHooks) => Promise<JobResult<J>>;

/** Types a page may open while a worker in the same browser cannot. */
const mayOpenOnPage = (error: unknown, { type }: ImageInfo) =>
  error instanceof ImageError && error.kind === "decode" && (type === "heic" || type === "avif");

/** The caller hears about a cancel at once, while the job keeps its place in the queue until it has really stopped. */
const orAborted = <T>(work: Promise<T>, signal: AbortSignal | undefined): Promise<T> => {
  if (!signal) return work;
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
};

export const createJobRunner = (worker: WorkerClient, runOnPage: JobRunner, queue: JobQueue): JobRunner => (job, hooks) =>
  orAborted(queue.run(job.info.width * job.info.height, async () => {
    let reported = 0;
    const onProgress = hooks.onProgress && ((fraction: number) => {
      if (fraction > reported) hooks.onProgress!((reported = fraction));
    });
    try {
      return await worker.run(job, { ...hooks, onProgress });
    } catch (error) {
      if (!(error instanceof WorkerUnavailable) && !mayOpenOnPage(error, job.info)) throw error;
      hooks.signal?.throwIfAborted();
      return runOnPage(job, { ...hooks, onProgress });
    }
  }, hooks.signal), hooks.signal);

/** Loaded only without worker support, so most visitors never download it. */
const runOnPage: JobRunner = async (job, hooks) => {
  const { createDocumentBackend, runJob } = await import("./page-fallback");
  return runJob(job, createDocumentBackend(), hooks);
};

let shared: JobRunner | null = null;

/** Two photos of 12 megapixels at once, or one large one. */
const LIMITS = { maxJobs: 2, maxWeight: 30_000_000 };

export const runImageJob: JobRunner = (job, hooks) => {
  shared ??= createJobRunner(
    // Vite recognizes exactly this form and builds the worker as a file of its own.
    createWorkerClient(() => new Worker(new URL("./image-worker.ts", import.meta.url), { type: "module" })),
    runOnPage,
    createJobQueue(LIMITS),
  );
  return shared(job, hooks);
};

export const pageCanvasLimits = () => canvasLimitsFor(navigator);
