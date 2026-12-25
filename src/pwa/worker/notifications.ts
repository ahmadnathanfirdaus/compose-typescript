import { NOTIFICATION_CLICK } from "../../device/notification-click.ts";
import { OPEN_PAGE, SUBSCRIPTION_CHANGED } from "../messages.ts";
import type { WorkerConfig } from "./config.ts";
import { quietly, type WindowClient, type WorkerScope } from "./scope.ts";

/** What a push message shows. This is also the format that is understood without toNotification(). */
export interface PushMessage {
  title: string;
  body?: string;
  iconUrl?: string;
  /** Page of the app to open, e.g. "/messages/5". */
  href?: string;
  /** A newer message with the same tag replaces the older one. */
  tag?: string;
  /** Number for the icon of the app. Without it, the number of notifications that are still shown. */
  badgeCount?: number;
}
export interface PushOptions {
  /** Turns what the server sent into a notification. Not needed when it already has the fields of PushMessage. */
  toNotification?: (payload: unknown) => PushMessage;
  /**
   * The browser replaced the subscription while no page was open. Send the new one to the server here, with the cookies
   * of the person. Without it, that waits until the app is opened, and messages until then are lost.
   */
  onSubscriptionChange?: (subscription: PushSubscriptionJSON, old: PushSubscriptionJSON | null) => Promise<unknown>;
}

const ANSWER_MS = 1000;

/** true when the page did what it was asked. Pages that are asleep or still loading do not answer. */
const askPage = (client: WindowClient, message: object): Promise<boolean> =>
  new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    const finish = (answer: boolean) => {
      clearTimeout(timer);
      port1.close();
      resolve(answer);
    };
    const timer = setTimeout(finish, ANSWER_MS, false);
    port1.onmessage = ({ data }) => finish(data === true);
    client.postMessage(message, [port2]);
  });

const isMessage = (value: unknown): value is PushMessage => typeof (value as PushMessage | null)?.title === "string";

export const handleNotifications = (scope: WorkerScope, config: WorkerConfig, options: PushOptions): void => {
  const { registration, clients } = scope;
  /** Paths are meant within the site, which may live in a folder. */
  const addressOf = (href: string): URL => new URL(href.startsWith("/") ? config.base + href.slice(1) : href, scope.location.origin + config.base);

  const updateBadge = async (count?: number): Promise<void> => {
    const number = count ?? (await registration.getNotifications()).length;
    await (number ? scope.navigator.setAppBadge?.(number) : scope.navigator.clearAppBadge?.());
  };

  const read = (event: { data: { json(): unknown; text(): string } | null }): PushMessage => {
    let payload: unknown = null;
    try {
      payload = event.data?.json();
    } catch {
      payload = { title: config.name, body: event.data?.text() };
    }
    try {
      const message = options.toNotification ? options.toNotification(payload) : payload;
      if (isMessage(message)) return message;
    } catch (error) {
      console.error("toNotification() failed:", error);
    }
    // Browsers take the permission away from sites that receive messages without showing them.
    return { title: config.name };
  };

  scope.addEventListener("push", (event) => {
    const { title, body, iconUrl, href, tag, badgeCount } = read(event);
    event.waitUntil((async () => {
      await registration.showNotification(title, {
        body, icon: iconUrl, badge: config.badge, tag, data: { url: href ?? "/" },
        // Otherwise a message that replaces another one arrives without a sound.
        ...(tag && { renotify: true }),
      });
      await quietly(() => updateBadge(badgeCount));
    })());
  });

  const openPage = async (target: URL): Promise<unknown> => {
    if (target.origin !== scope.location.origin) return clients.openWindow(target.href);
    const windows = [...(await clients.matchAll({ type: "window", includeUncontrolled: true }))].filter((c) => new URL(c.url).pathname.startsWith(config.base));
    const already = windows.find((c) => c.url === target.href);
    if (already) return already.focus();
    const best = windows.find((c) => c.focused) ?? windows.find((c) => c.visibilityState === "visible") ?? windows[0];
    if (!best) return clients.openWindow(target.href);
    // Focus first: browsers only allow it for a moment after the click.
    await quietly(() => best.focus());
    // The app moves there itself, so a video or a half-written text elsewhere in the page is not lost.
    if (await askPage(best, { type: OPEN_PAGE, href: target.href })) return;
    // Only works for pages that this worker is in charge of.
    return best.navigate(target.href).catch(() => clients.openWindow(target.href));
  };

  scope.addEventListener("notificationclick", (event) => {
    const { notification } = event;
    const { composeTsId, url } = (notification.data ?? {}) as { composeTsId?: string; url?: string };
    notification.close();
    event.waitUntil((async () => {
      void quietly(updateBadge);
      if (composeTsId) {
        // Shown by a page, which may still be open and know what to do.
        for (const client of await clients.matchAll({ type: "window", includeUncontrolled: true })) {
          if (await askPage(client, { type: NOTIFICATION_CLICK, id: composeTsId })) return client.focus();
        }
      }
      await openPage(addressOf(url ?? "/"));
    })());
  });
  scope.addEventListener("notificationclose", (event) => event.waitUntil(quietly(updateBadge)));

  scope.addEventListener("pushsubscriptionchange", (event) => {
    event.waitUntil((async () => {
      const old = event.oldSubscription ?? null;
      let next = event.newSubscription ?? (await registration.pushManager.getSubscription());
      const key = old?.options.applicationServerKey;
      if (!next && key) next = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      if (next) await options.onSubscriptionChange?.(next.toJSON(), old?.toJSON() ?? null);
      for (const client of await clients.matchAll({ type: "window" })) client.postMessage({ type: SUBSCRIPTION_CHANGED });
    })());
  });
};
