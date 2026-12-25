import { QUEUE_CHANGED, QUEUED_HEADER } from "../messages.ts";
import type { WorkerConfig } from "./config.ts";
import { quietly, type WorkerScope } from "./scope.ts";

export const SYNC_TAG = "compose-typescript:queue";
/** What waits is kept on the disk of the person. Large uploads belong in createUploadManager(), which can continue them. */
const MAX_BODY_BYTES = 1_000_000;
const KEY_HEADER = "Idempotency-Key";

interface QueuedRequest {
  id?: number;
  url: string;
  method: string;
  headers: [string, string][];
  body: ArrayBuffer | null;
  time: number;
}

const done = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

/** Requests that found no connection, sent again in the same order once there is one. */
export const createRequestQueue = (scope: WorkerScope, config: WorkerConfig, prefix: string) => {
  let opened: Promise<IDBDatabase> | null = null;
  const open = (): Promise<IDBDatabase> => {
    const request = scope.indexedDB.open(`${prefix}queue`, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("requests", { keyPath: "id", autoIncrement: true });
    return done(request);
  };
  const store = async (mode: IDBTransactionMode): Promise<IDBObjectStore> =>
    (await (opened ??= open())).transaction("requests", mode).objectStore("requests");

  const count = async (): Promise<number> => (config.queue ? done((await store("readonly")).count()) : 0);
  const announce = async (): Promise<void> => {
    const message = { type: QUEUE_CHANGED, count: await count() };
    for (const client of await scope.clients.matchAll({ type: "window" })) client.postMessage(message);
  };

  const patterns = config.queue?.addresses.map((source) => new RegExp(source)) ?? [];
  let sending: Promise<void> | null = null;

  const sendAll = async (): Promise<void> => {
    for (const item of (await done((await store("readonly")).getAll())) as QueuedRequest[]) {
      if (Date.now() - item.time < config.queue!.maxAgeSeconds * 1000) {
        // Throws without a connection. Then this one and all after it wait for the next time.
        const response = await scope.fetch(item.url, { method: item.method, headers: item.headers, body: item.body, credentials: "same-origin" });
        if (response.status >= 500 || response.status === 429) throw new Error(`${item.url} answered ${response.status}`);
      }
      await done((await store("readwrite")).delete(item.id!));
      await announce();
    }
  };

  const queue = {
    count,
    takes: (request: Request, url: URL): boolean =>
      Boolean(config.queue?.methods.includes(request.method)) && url.origin === scope.location.origin && patterns.some((p) => p.test(url.pathname)),

    async fetchOrKeep(request: Request): Promise<Response> {
      const headers = new Headers(request.headers);
      // The connection may have broken after the server did its work. With the same key it can tell.
      if (!headers.has(KEY_HEADER)) headers.set(KEY_HEADER, crypto.randomUUID());
      const body = await request.arrayBuffer();
      const { url, method } = request;
      // What waits comes first, or an edit could arrive before the text it belongs to.
      await quietly(async () => { if (await count()) await queue.send(); });
      try {
        return await scope.fetch(url, { method, headers, body: body.byteLength ? body : null, credentials: "same-origin", signal: request.signal });
      } catch (error) {
        if (request.signal.aborted || body.byteLength > MAX_BODY_BYTES) throw error;
        try {
          await done((await store("readwrite")).add({ url, method, headers: [...headers], body: body.byteLength ? body : null, time: Date.now() }));
        } catch {
          throw error; // no room to keep it, so the page has to know
        }
        // Browsers without background sync try again when a page tells them that the connection is back.
        await quietly(() => scope.registration.sync?.register(SYNC_TAG));
        await quietly(announce);
        return new Response(null, { status: 202, headers: { [QUEUED_HEADER]: "1" } });
      }
    },

    /** Rejects while something is left, which tells the browser to try again later. */
    send: (): Promise<void> => (sending ??= (config.queue ? sendAll() : Promise.resolve()).finally(() => { sending = null; })),

    async clear(): Promise<void> {
      if (!config.queue) return;
      await done((await store("readwrite")).clear());
      await announce();
    },
  };
  return queue;
};
