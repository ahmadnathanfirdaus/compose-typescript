import type { WorkerConfig } from "./config.ts";
import type { WorkerScope } from "./scope.ts";

const PARALLEL = 6;

/** A redirected answer is refused for opening a page, so it is written down as a plain one. */
const plain = (response: Response): Response =>
  response.redirected ? new Response(response.body, { status: 200, headers: response.headers }) : response;

export const createPrecache = (scope: WorkerScope, config: WorkerConfig, prefix: string) => {
  const name = `${prefix}start:${config.version}`;
  const urls = new Set(config.precache.map(([url]) => url));

  return {
    has: (path: string): boolean => urls.has(path),
    match: async (path: string): Promise<Response | undefined> => (await scope.caches.open(name)).match(path),

    /** All or nothing: when one file is missing the install fails, and the version before stays in use. */
    async fill(): Promise<void> {
      const cache = await scope.caches.open(name);
      const waiting = [...config.precache];
      const work = async (): Promise<void> => {
        for (let next = waiting.shift(); next; next = waiting.shift()) {
          const [url, revision] = next;
          // Files with a hash never change, so the ones from the version before can be used again.
          const known = revision === null ? await scope.caches.match(url) : undefined;
          const response = known ?? (await scope.fetch(new Request(new URL(url, scope.location.origin), { cache: "reload", credentials: "same-origin" })));
          if (!response.ok) throw new Error(`${url} answered ${response.status}`);
          await cache.put(url, plain(response));
        }
      };
      await Promise.all(Array.from({ length: PARALLEL }, work));
    },

    async removeOld(assetsCache: string): Promise<void> {
      for (const cache of await scope.caches.keys()) if (cache.startsWith(`${prefix}start:`) && cache !== name) await scope.caches.delete(cache);
      const current = new Set(config.assets);
      const assets = await scope.caches.open(assetsCache);
      for (const request of await assets.keys()) if (!current.has(new URL(request.url).pathname)) await assets.delete(request);
    },
  };
};
