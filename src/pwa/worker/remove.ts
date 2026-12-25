import { quietly, type WorkerScope } from "./scope.ts";

/**
 * Takes the place of a worker that is no longer wanted: throws away what it stored, unregisters, and loads open pages
 * anew from the network. Browsers look for a new worker by themselves, so this reaches everyone who visits again.
 */
export const removeWorker = (scope: WorkerScope, prefix: string): void => {
  scope.addEventListener("install", () => void scope.skipWaiting());
  scope.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
      for (const cache of await scope.caches.keys()) if (cache.startsWith(prefix)) await scope.caches.delete(cache);
      scope.indexedDB.deleteDatabase(`${prefix}queue`);
      const windows = await scope.clients.matchAll({ type: "window" });
      await scope.registration.unregister();
      for (const client of windows) await quietly(() => client.navigate(client.url));
    })());
  });
};
