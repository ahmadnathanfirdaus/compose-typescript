import type { PageModule } from "./page.ts";
import { renderingOf, type Route } from "./routes.ts";

/** The files of a page did not arrive: no connection, or a newer version of the site replaced them. */
export class DownloadError extends Error {
  constructor(what: string, cause: unknown) {
    super(`Could not download ${what}.`, { cause });
    this.name = "DownloadError";
  }
}

/** Downloads the code of a page once. Pages from an eager glob already have it. */
export const downloadPage = (route: Route): Promise<PageModule> => {
  if (route.module) return Promise.resolve(route.module);
  return (route.downloading ??= route.loader!().then(
    (module) => (route.module = module as PageModule),
    (cause) => {
      route.downloading = null;
      throw new DownloadError(`the page ${route.pattern}`, cause);
    },
  ));
};

/** Whether a page has a load(). undefined: only its code can tell. */
export const hasLoad = (route: Route | null): boolean | undefined =>
  !route ? false : route.module ? Boolean(route.module.load) : route.loader?.hasLoad;

/** true when load() may answer differently for another query, because it sees the request. */
export const loadsPerRequest = (route: Route | null): boolean =>
  Boolean(hasLoad(route)) && renderingOf(route!) === "server";

const RELOADED_KEY = "compose-typescript:reloaded";
/** A reload that did not help is not tried again for this long. */
const RELOAD_PAUSE_MS = 30_000;

/** Replaced by apps that use a service worker, which has to let go of the old version first. */
let beforeReload = async (): Promise<void> => {};
export const setBeforeReload = (prepare: () => Promise<void>): void => {
  beforeReload = prepare;
};

const isServerReachable = async (): Promise<boolean> => {
  try {
    const { ok, status } = await fetch(location.href, { method: "HEAD", cache: "no-store" });
    return ok || status === 404;
  } catch {
    return false;
  }
};

/** Without storage nobody could tell a first reload from an endless series of them. */
const mayReload = (): boolean => {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_KEY)) < RELOAD_PAUSE_MS) return false;
    sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
    return true;
  } catch {
    return false;
  }
};

/**
 * After a failed download: loads the current address anew when the server answers. That brings the new version after a
 * deployment, and it is the only way out in browsers that remember a failed import. Resolves to false when it is no use.
 */
export const reloadForNewCode = async (): Promise<boolean> => {
  if (!(await isServerReachable()) || !mayReload()) return false;
  await beforeReload();
  location.reload();
  return true;
};
