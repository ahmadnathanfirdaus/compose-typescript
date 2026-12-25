import { canUseOffscreenCanvas, createOffscreenBackend } from "../canvas/canvas-backend";
import type { FromWorker, ToWorker } from "./messages";
import { toPlainError } from "./plain-error";
import { runJob } from "./run-job";

// The project is typed for pages, so only the part of the worker scope that is used gets a type here.
const scope = globalThis as unknown as {
  postMessage: (message: FromWorker) => void;
  addEventListener: (type: "message", listener: (event: MessageEvent<ToWorker>) => void) => void;
};

const backend = createOffscreenBackend();
const running = new Map<number, AbortController>();

scope.addEventListener("message", ({ data }) => {
  if (data.type === "cancel") {
    running.get(data.id)?.abort();
    return;
  }
  const { id, job } = data;
  const controller = new AbortController();
  running.set(id, controller);
  runJob(job, backend, { signal: controller.signal, onProgress: (fraction) => scope.postMessage({ type: "progress", id, fraction }) })
    .then(
      (result) => scope.postMessage({ type: "done", id, result }),
      (error) => scope.postMessage({ type: "failed", id, error: toPlainError(error) }),
    )
    .finally(() => running.delete(id));
});

scope.postMessage({ type: "ready", supported: canUseOffscreenCanvas() });
