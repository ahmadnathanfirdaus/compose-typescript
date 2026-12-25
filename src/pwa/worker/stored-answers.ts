import type { RuntimeRule } from "./config.ts";
import type { WorkerScope } from "./scope.ts";

const STORED_AT = "X-Compose-Typescript-Stored-At";

/** false for a failure, part of a file, and what is meant for one person. */
const isStorable = (request: Request, response: Response, personal: boolean): boolean => {
  if (response.status !== 200 || response.type === "opaque") return false;
  if (personal) return true;
  const caching = response.headers.get("Cache-Control") ?? "";
  const vary = response.headers.get("Vary") ?? "";
  return !request.headers.has("Authorization") && !/\b(no-store|private)\b/i.test(caching) && !/\*|\b(cookie|authorization)\b/i.test(vary);
};

type Limits = Pick<RuntimeRule, "maxEntries" | "maxAgeSeconds" | "personal">;

/** One cache with a limit on number and age. The browser only knows a limit on the size of the whole site. */
export const createStoredAnswers = (scope: WorkerScope, cacheName: string, { maxEntries, maxAgeSeconds, personal }: Limits) => {
  const isFresh = (response: Response) => Date.now() - Number(response.headers.get(STORED_AT)) < maxAgeSeconds * 1000;

  return {
    async read(request: Request): Promise<Response | null> {
      const cache = await scope.caches.open(cacheName);
      const found = await cache.match(request);
      if (!found) return null;
      if (isFresh(found)) return found;
      await cache.delete(request);
      return null;
    },

    accepts: (request: Request, response: Response): boolean => isStorable(request, response, personal),

    /** Reads the answer to its end, so pass a clone when it is needed elsewhere. */
    async write(request: Request, response: Response): Promise<void> {
      const headers = new Headers(response.headers);
      headers.set(STORED_AT, String(Date.now()));
      const cache = await scope.caches.open(cacheName);
      // The oldest come first in keys(), so an entry that is renewed has to move to the end.
      await cache.delete(request);
      await cache.put(request, new Response(response.body, { status: 200, headers }));
      const keys = await cache.keys();
      for (const old of keys.slice(0, Math.max(0, keys.length - maxEntries))) await cache.delete(old);
    },
  };
};
export type StoredAnswers = ReturnType<typeof createStoredAnswers>;
