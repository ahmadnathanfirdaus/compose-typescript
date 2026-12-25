import { APPLY_UPDATE, CLEAR_DATA, SEND_QUEUE } from "../messages.ts";
import { EMPTY_CONFIG, type RuntimeRule, type WorkerConfig } from "./config.ts";
import { handleNotifications, type PushOptions } from "./notifications.ts";
import { createPrecache } from "./precache.ts";
import { removeWorker } from "./remove.ts";
import { createRequestQueue, SYNC_TAG } from "./request-queue.ts";
import { quietly, type FetchEvent, type WorkerScope } from "./scope.ts";
import { createStoredAnswers, type StoredAnswers } from "./stored-answers.ts";
import { createStrategies } from "./strategies.ts";

export type { PushMessage, PushOptions } from "./notifications.ts";

export interface WorkerOptions {
  push?: PushOptions;
}

declare const __COMPOSE_TS_WORKER__: (WorkerConfig & { isRemoved?: boolean }) | undefined;

const WEEK_SECONDS = 7 * 24 * 60 * 60;

/** Every name starts with the folder of the site, because several sites can share one address. */
export const prefixOf = (base: string): string => `compose-typescript:${base}:`;

interface KnownRule extends RuntimeRule {
  matches: RegExp;
  stored: StoredAnswers;
}

/**
 * Starts the service worker of the app. Only needed in a worker file of your own (`pwa.worker` of the plugin):
 *
 *   installWorker({ push: { toNotification: (message) => ({ title: message.subject }) } });
 *
 * What it stores is decided by the plugin options. Without a rule nothing but the start files, files with a hash in
 * their name, and visited pages that are the same for everyone is kept: no API answers, and no pages made per request.
 */
export const installWorker = (options: WorkerOptions = {}, scope: WorkerScope = self as unknown as WorkerScope): void => {
  const config = typeof __COMPOSE_TS_WORKER__ === "undefined" ? EMPTY_CONFIG : __COMPOSE_TS_WORKER__!;
  const prefix = prefixOf(config.base);
  if ("isRemoved" in config && config.isRemoved) return removeWorker(scope, prefix);

  const precache = createPrecache(scope, config, prefix);
  const queue = createRequestQueue(scope, config, prefix);
  const strategies = createStrategies(scope);
  const assetsCache = `${prefix}assets`;
  const assets = new Set(config.assets);
  const storedAssets = createStoredAnswers(scope, assetsCache, { maxEntries: Infinity, maxAgeSeconds: Infinity, personal: true });
  const visited = createStoredAnswers(scope, `${prefix}pages`, { maxEntries: 50, maxAgeSeconds: WEEK_SECONDS, personal: false });
  const rules: KnownRule[] = config.rules.map((rule) => ({
    ...rule, matches: new RegExp(rule.addresses), stored: createStoredAnswers(scope, `${prefix}rule:${rule.name}`, rule),
  }));
  const [browserPages, exportedPages] = [config.pages.browser, config.pages.exported].map((list) => list.map((source) => new RegExp(source)));
  const files = new Set(config.files);

  const offlinePage = async (path: string): Promise<Response | undefined> => {
    const language = Object.keys(config.offline).find((l) => l && path.slice(config.base.length).split("/")[0] === l) ?? "";
    const page = config.offline[language];
    return page === undefined ? undefined : precache.match(page);
  };

  const answerPage = async (event: FetchEvent, path: string): Promise<Response> => {
    const isExported = exportedPages.some((p) => p.test(path));
    // First match wins in the router too: /about is a page of its own, even next to /[name].
    if (config.shell && !isExported && browserPages.some((p) => p.test(path))) {
      const shell = await precache.match(config.shell);
      if (shell) return shell;
    }
    try {
      return await (isExported ? strategies["network-first"](event, visited, 5) : scope.fetch(event.request));
    } catch (error) {
      const page = await offlinePage(path);
      if (page) return page;
      throw error;
    }
  };

  /** null: none of our business, the browser does what it always does. */
  const answer = (event: FetchEvent): Promise<Response> | null => {
    const { request } = event;
    const url = new URL(request.url);
    const isOwn = url.origin === scope.location.origin;
    if (request.method !== "GET") return queue.takes(request, url) ? queue.fetchOrKeep(request) : null;
    // Parts of a video cannot be stored, and a full answer would confuse the player.
    if (request.headers.has("Range")) return null;

    const rule = rules.find((r) => r.matches.test(isOwn ? url.pathname : url.origin + url.pathname));
    if (rule?.strategy === "never") return null;
    if (isOwn && request.mode !== "navigate" && precache.has(url.pathname)) {
      return precache.match(url.pathname).then((found) => found ?? scope.fetch(request));
    }
    if (rule) return strategies[rule.strategy](event, rule.stored, rule.timeoutSeconds);
    if (!isOwn) return null;
    if (assets.has(url.pathname)) return strategies["cache-first"](event, storedAssets, 0);
    if (request.mode === "navigate") return files.has(url.pathname) ? null : answerPage(event, url.pathname);
    const isPageData = url.pathname.endsWith("/data.json") && exportedPages.some((p) => p.test(url.pathname.slice(0, -"/data.json".length) || "/"));
    return isPageData ? strategies["network-first"](event, visited, 5) : null;
  };

  scope.addEventListener("install", (event) => event.waitUntil(precache.fill()));
  scope.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
      await precache.removeOld(assetsCache);
      const known = new Set(config.rules.map((rule) => `${prefix}rule:${rule.name}`));
      for (const cache of await scope.caches.keys()) if (cache.startsWith(`${prefix}rule:`) && !known.has(cache)) await scope.caches.delete(cache);
      await scope.clients.claim();
    })());
  });
  scope.addEventListener("fetch", (event) => {
    const response = answer(event);
    if (response) event.respondWith(response);
  });
  scope.addEventListener("sync", (event) => {
    if (event.tag === SYNC_TAG) event.waitUntil(queue.send());
  });
  scope.addEventListener("message", (event) => {
    const reply = (value: unknown) => event.ports[0]?.postMessage(value);
    switch (event.data?.type) {
      case APPLY_UPDATE:
        return void scope.skipWaiting();
      case SEND_QUEUE:
        return event.waitUntil(quietly(async () => {
          await queue.send().catch(() => {}); // still no connection
          reply(await queue.count());
        }));
      case CLEAR_DATA:
        return event.waitUntil((async () => {
          for (const cache of await scope.caches.keys()) if (cache.startsWith(`${prefix}rule:`) || cache === `${prefix}pages`) await scope.caches.delete(cache);
          await queue.clear();
          await quietly(() => scope.navigator.clearAppBadge?.());
          for (const notification of await scope.registration.getNotifications()) notification.close();
          reply(true);
        })());
    }
  });
  handleNotifications(scope, config, options.push ?? {});
};
