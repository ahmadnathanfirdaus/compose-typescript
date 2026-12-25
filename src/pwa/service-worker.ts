import { mutableStateOf } from "../runtime/state.ts";
import type { WorkerMessage } from "./messages.ts";

/**
 * What the page knows about its service worker. Filled by connect.ts after the app has started, so while composing the
 * first time everything here still has its starting value, as in the exported HTML.
 */
export const workerState = {
  /** A new version is installed, or already in charge while this page still runs the old code. */
  isUpdateReady: mutableStateOf(false),
  /** Requests that wait for a connection. */
  queuedCount: mutableStateOf(0),
};

/** Asks the active worker something. null when there is none, or when it does not answer. */
export const askWorker = async (message: object, timeoutMillis = 5000): Promise<unknown> => {
  const worker = (await navigator.serviceWorker?.getRegistration().catch(() => undefined))?.active;
  if (!worker) return null;
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    const finish = (answer: unknown) => {
      clearTimeout(timer);
      port1.close();
      resolve(answer);
    };
    const timer = setTimeout(finish, timeoutMillis, null);
    port1.onmessage = ({ data }) => finish(data);
    worker.postMessage(message, [port2]);
  });
};

export const onWorkerMessage = <T extends WorkerMessage["type"]>(
  type: T, listener: (message: Extract<WorkerMessage, { type: T }>, answer: (value: unknown) => void) => void,
): (() => void) => {
  const receive = ({ data, ports }: MessageEvent) => {
    if (data?.type === type) listener(data, (value) => ports[0]?.postMessage(value));
  };
  navigator.serviceWorker.addEventListener("message", receive);
  return () => navigator.serviceWorker.removeEventListener("message", receive);
};

/** Resolves when `check` passes after one of the events, or after the time limit. */
const waitFor = (target: EventTarget, type: string, check: () => boolean, timeoutMillis: number): Promise<void> =>
  new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      target.removeEventListener(type, look);
      resolve();
    };
    const look = () => { if (check()) finish(); };
    const timer = setTimeout(finish, timeoutMillis);
    target.addEventListener(type, look);
    look();
  });

/** Puts a version that waits in charge. */
export const activateWaiting = async (registration: ServiceWorkerRegistration, applyMessage: object): Promise<void> => {
  const next = registration.waiting ?? registration.installing;
  if (!next) return;
  await waitFor(next, "statechange", () => next.state !== "installing", 15_000);
  if (next.state !== "installed") return;
  next.postMessage(applyMessage);
  await waitFor(next, "statechange", () => next.state === "activated", 5000);
};
