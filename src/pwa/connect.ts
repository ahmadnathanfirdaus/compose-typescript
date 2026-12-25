import { setBeforeReload } from "../router/page-code.ts";
import type { Router } from "../router/router.ts";
import { withBase } from "../router/urls.ts";
import { catchInstallPrompt } from "./install-prompt.ts";
import { APPLY_UPDATE, OPEN_PAGE, QUEUE_CHANGED, SEND_QUEUE } from "./messages.ts";
import { activateWaiting, askWorker, onWorkerMessage, workerState } from "./service-worker.ts";

const WORKER_FILE = "/sw.js";
/** Apps on a phone stay open for days, and browsers only look for a new worker when a page is loaded. */
const CHECK_INTERVAL_MS = 60 * 60 * 1000;

const followUpdates = (registration: ServiceWorkerRegistration): void => {
  const { serviceWorker } = navigator;
  const notice = () => {
    // The very first worker is no update.
    if (registration.waiting && serviceWorker.controller) workerState.isUpdateReady.value = true;
  };
  notice();
  registration.addEventListener("updatefound", () => registration.installing?.addEventListener("statechange", notice));

  let checkedAt = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || Date.now() - checkedAt < CHECK_INTERVAL_MS) return;
    checkedAt = Date.now();
    registration.update().catch(() => {}); // offline
  });
};

/** Called by createApp() when the plugin has the `pwa` option. */
export const connectServiceWorker = (router: Router): void => {
  catchInstallPrompt();
  const { serviceWorker } = navigator;
  if (!serviceWorker || !window.isSecureContext) return;

  let hadController = Boolean(serviceWorker.controller);
  serviceWorker.addEventListener("controllerchange", () => {
    // Another tab agreed to the new version. This one goes on with the old code until it is loaded again.
    if (hadController) workerState.isUpdateReady.value = true;
    hadController = true;
  });
  onWorkerMessage(OPEN_PAGE, ({ href }, answer) => {
    if (new URL(href, location.href).origin !== location.origin) return;
    answer(true);
    router.navigate(href);
  });
  onWorkerMessage(QUEUE_CHANGED, ({ count }) => { workerState.queuedCount.value = count; });
  const sendQueue = async () => {
    const count = await askWorker({ type: SEND_QUEUE }, 30_000);
    if (typeof count === "number") workerState.queuedCount.value = count;
  };
  addEventListener("online", () => void sendQueue());

  const register = async () => {
    try {
      followUpdates(await serviceWorker.register(withBase(WORKER_FILE), { scope: withBase("/"), updateViaCache: "none" }));
      await sendQueue();
    } catch (error) {
      console.warn("The service worker could not start:", error);
    }
  };
  // The first page comes first: installing downloads files too.
  if (document.readyState === "complete") void register();
  else addEventListener("load", () => void register(), { once: true });

  setBeforeReload(async () => {
    const registration = await serviceWorker.getRegistration();
    if (!registration) return;
    await registration.update().catch(() => {});
    // The old worker would answer the reload with the old start file.
    await activateWaiting(registration, { type: APPLY_UPDATE });
  });
};
