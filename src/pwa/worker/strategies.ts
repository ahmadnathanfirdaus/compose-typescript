import type { CacheStrategy } from "./config.ts";
import type { FetchEvent, WorkerScope } from "./scope.ts";
import { quietly } from "./scope.ts";
import type { StoredAnswers } from "./stored-answers.ts";

type Answer = (event: FetchEvent, stored: StoredAnswers, timeoutSeconds: number) => Promise<Response>;

export const createStrategies = (scope: WorkerScope): Record<Exclude<CacheStrategy, "never">, Answer> => {
  /**
   * Storing happens next to the answer, so a full disk does not keep the page from what it asked for. The event is told
   * right away: once its answer is out, a browser no longer lets it wait for more.
   */
  const ask = (event: FetchEvent, stored: StoredAnswers): Promise<Response> => {
    const { request } = event;
    let storing: Promise<void> | undefined;
    const network = scope.fetch(request).then((response) => {
      if (stored.accepts(request, response)) {
        const copy = response.clone();
        storing = quietly(() => stored.write(request, copy));
      }
      return response;
    });
    event.waitUntil(network.then(() => storing, () => {}));
    return network;
  };

  return {
    "cache-first": async (event, stored) => (await stored.read(event.request)) ?? ask(event, stored),

    "network-first": async (event, stored, timeoutSeconds) => {
      const network = ask(event, stored);
      network.catch(() => {}); // it may fail after the stored answer was used
      const late = new Promise<null>((resolve) => setTimeout(resolve, timeoutSeconds * 1000, null));
      try {
        const first = await Promise.race([network, late]);
        // Slow, but without anything stored there is nothing better than waiting.
        return first ?? (await stored.read(event.request)) ?? (await network);
      } catch (error) {
        const old = await stored.read(event.request);
        if (old) return old;
        throw error;
      }
    },

    "stale-while-revalidate": async (event, stored) => {
      const old = await stored.read(event.request);
      const network = ask(event, stored);
      if (!old) return network;
      network.catch(() => {}); // the old answer is good enough
      return old;
    },
  };
};
