import { ImageError } from "../image-error";
import type { ProcessImageHooks } from "../types";
import type { FromWorker, ImageJob, JobResult, ToWorker } from "./messages";
import { fromPlainError } from "./plain-error";

/** The part of Worker that is used, so tests can bring their own. */
export interface WorkerLike {
  postMessage(message: ToWorker): void;
  terminate(): void;
  onmessage: ((event: MessageEvent<FromWorker>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror: ((event: MessageEvent) => void) | null;
}

/** The worker could not start or lacks OffscreenCanvas. The page has to do the work itself. */
export class WorkerUnavailable extends Error {}

export interface WorkerClient {
  /** After a cancel this only ends once the worker has stopped, so its memory is free again. */
  run<J extends ImageJob>(job: J, hooks: ProcessImageHooks): Promise<JobResult<J>>;
}

interface Waiting {
  resolve: (result: never) => void;
  reject: (error: unknown) => void;
  onProgress?: (fraction: number) => void;
}

interface Session {
  worker: WorkerLike;
  ready: Promise<void>;
  waiting: Map<number, Waiting>;
  idle?: ReturnType<typeof setTimeout>;
}

/** Starts one worker when it is needed, shares it, and stops it after a quiet period to give its memory back. */
export const createWorkerClient = (create: () => WorkerLike, idleMs = 20_000): WorkerClient => {
  let session: Session | null = null;
  let unsupported = false;
  let nextId = 0;

  const start = (): Session => {
    const worker = create();
    const waiting = new Map<number, Waiting>();
    let isReady = false;
    const current: Session = { worker, waiting, ready: Promise.resolve() };
    const stop = (error: Error) => {
      worker.terminate();
      clearTimeout(current.idle);
      if (session === current) session = null;
      for (const { reject } of waiting.values()) reject(error);
      waiting.clear();
    };
    current.ready = new Promise<void>((resolve, reject) => {
      worker.onmessage = ({ data }) => {
        if (data.type === "ready") {
          isReady = true;
          if (data.supported) return resolve();
          unsupported = true;
          stop(new WorkerUnavailable());
          return reject(new WorkerUnavailable());
        }
        const job = waiting.get(data.id);
        if (!job) return;
        if (data.type === "progress") return job.onProgress?.(data.fraction);
        waiting.delete(data.id);
        if (data.type === "done") job.resolve(data.result as never);
        else job.reject(fromPlainError(data.error));
      };
      worker.onerror = (event) => {
        event.preventDefault?.();
        // Before the first message the script did not load, for example because of a content security policy.
        // Later it means the work itself went wrong, most likely for lack of memory, and the page would fare no better.
        const error = isReady ? new ImageError("worker", { cause: event.error }) : new WorkerUnavailable();
        stop(error);
        reject(error);
      };
      worker.onmessageerror = () => stop(new ImageError("worker"));
    });
    return current;
  };

  return {
    run: async (job, { signal, onProgress }) => {
      signal?.throwIfAborted();
      if (unsupported) throw new WorkerUnavailable();
      try {
        session ??= start();
      } catch (error) {
        throw new WorkerUnavailable(undefined, { cause: error });
      }
      const current = session;
      clearTimeout(current.idle);
      const id = nextId++;
      const cancel = () => current.worker.postMessage({ type: "cancel", id });
      try {
        return await new Promise((resolve, reject) => {
          current.waiting.set(id, { resolve, reject, onProgress });
          current.ready.then(() => {
            signal?.throwIfAborted();
            current.worker.postMessage({ type: "run", id, job });
            signal?.addEventListener("abort", cancel, { once: true });
          }).catch(reject);
        });
      } finally {
        current.waiting.delete(id);
        signal?.removeEventListener("abort", cancel);
        if (session === current && !current.waiting.size) {
          current.idle = setTimeout(() => {
            session = null;
            current.worker.terminate();
          }, idleMs);
        }
      }
    },
  };
};
