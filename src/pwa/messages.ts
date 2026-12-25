/** What pages and the service worker tell each other. Kept apart, because both sides load it. */

/** Page to worker: start working now, the person agreed to the new version. */
export const APPLY_UPDATE = "compose-typescript:apply-update";
/** Page to worker: forget everything that may belong to a person. Answered on the port. */
export const CLEAR_DATA = "compose-typescript:clear-data";
/** Page to worker: the connection is back. Answered with the number of requests that still wait. */
export const SEND_QUEUE = "compose-typescript:send-queue";
/** Worker to page: how many requests wait for a connection. */
export const QUEUE_CHANGED = "compose-typescript:queue-changed";
/** Worker to page: open this page. Answered on the port, or else the worker loads it itself. */
export const OPEN_PAGE = "compose-typescript:open-page";
/** Worker to page: the browser replaced the push subscription. */
export const SUBSCRIPTION_CHANGED = "compose-typescript:subscription-changed";
/** Header of the answer to a request that was put in the queue. */
export const QUEUED_HEADER = "X-Compose-Typescript-Queued";

export type WorkerMessage =
  | { type: typeof QUEUE_CHANGED; count: number }
  | { type: typeof OPEN_PAGE; href: string }
  | { type: typeof SUBSCRIPTION_CHANGED };
