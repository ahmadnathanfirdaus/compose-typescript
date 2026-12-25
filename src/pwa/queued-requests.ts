import { CLEAR_DATA } from "./messages.ts";
import { askWorker, workerState } from "./service-worker.ts";

export interface QueuedRequests {
  /** Requests that wait for a connection. */
  readonly count: number;
}
/** For a line such as "2 messages will be sent once you are online". Needs `pwa.queue` in the plugin options. */
export const rememberQueuedRequests = (): QueuedRequests => ({ count: workerState.queuedCount.value });

/** true for the answer to a request that the service worker keeps for later: status 202, and no body. */
export { QUEUED_HEADER } from "./messages.ts";

/**
 * Call this when someone signs out: forgets answers stored by rules, visited pages, requests that wait, and
 * notifications. Otherwise the next person on this device could find them, or send them from another account.
 */
export const clearStoredData = async (): Promise<void> => {
  await askWorker({ type: CLEAR_DATA });
};
