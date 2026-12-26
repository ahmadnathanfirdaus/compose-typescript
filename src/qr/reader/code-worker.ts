import { canUseOffscreenCanvas, createOffscreenBackend } from "../../image/canvas/canvas-backend.ts";
import { ImageError } from "../../image/image-error.ts";
import type { FromWorker, ToWorker } from "./messages.ts";
import { JobRunner } from "./run-job.ts";

// The project is typed for pages, so only the part of the worker scope that is used gets a type here.
const scope = globalThis as unknown as {
  postMessage: (message: FromWorker) => void;
  addEventListener: (type: "message", listener: (event: MessageEvent<ToWorker>) => void) => void;
};
const runner = new JobRunner(createOffscreenBackend(), () => new OffscreenCanvas(1, 1));

scope.addEventListener("message", ({ data: { id, job } }) => {
  runner.run(job).then(
    (codes) => scope.postMessage({ type: "done", id, codes }),
    (error) => scope.postMessage({ type: "failed", id, kind: error instanceof ImageError ? error.kind : "other", message: String(error?.message ?? error) }),
  );
});
scope.postMessage({ type: "ready", hasCanvas: canUseOffscreenCanvas() });
