import type { FakePermissions } from "../../permissions/testing.ts";
import { replaceInBrowser } from "../../permissions/replace-browser.ts";
import { NOTIFICATION_CLICK } from "../notifications.ts";

export interface ShownNotification {
  title: string;
  body?: string;
  tag?: string;
  /** "worker" when it went through the service worker. */
  via: "page" | "worker";
}
export interface FakeNotifications {
  /** What is on the screen now. */
  readonly shown: ShownNotification[];
  /** As if the person clicked the one with this title. */
  click(title: string): void;
}
export interface FakeNotificationsOptions {
  /** Without this, notifications are allowed. */
  permissions?: FakePermissions;
  serviceWorker?: boolean;
  /** Like Chrome on Android, where notifications only work through a service worker. */
  needsServiceWorker?: boolean;
}

export const createFakeNotifications = (
  { permissions, serviceWorker = false, needsServiceWorker = false }: FakeNotificationsOptions = {},
): FakeNotifications => {
  type Entry = ShownNotification & { click(): void };
  let shown: Entry[] = [];
  const remove = (entry: Entry) => (shown = shown.filter((s) => s !== entry));
  /** The same tag replaces the older one. */
  const add = (entry: Entry) => (shown = [...shown.filter((s) => !entry.tag || s.tag !== entry.tag), entry]);

  replaceInBrowser(window, "isSecureContext", true);
  replaceInBrowser(window, "Notification", class {
    static get permission() {
      const status = permissions?.statusOf("notifications") ?? "granted";
      return status === "prompt" ? "default" : status;
    }
    static requestPermission = async () => (!permissions || (await permissions.ask("notifications")) ? "granted" : "denied");

    onclick: (() => void) | null = null;
    onclose: (() => void) | null = null;
    readonly tag: string;
    private readonly entry: Entry;
    constructor(readonly title: string, { body, tag }: NotificationOptions = {}) {
      if (needsServiceWorker) throw new TypeError("Illegal constructor. Use ServiceWorkerRegistration.showNotification() instead.");
      this.tag = tag ?? "";
      add(this.entry = { title, body, tag, via: "page", click: () => this.onclick?.() });
    }
    close() {
      remove(this.entry);
      this.onclose?.();
    }
  });

  const container = new EventTarget();
  const registration = {
    active: {},
    showNotification: async (title: string, { body, tag, data }: NotificationOptions = {}) => {
      const entry: Entry = {
        title, body, tag, via: "worker",
        click: () => {
          remove(entry);
          const { composeTsId: id } = data as { composeTsId: string };
          container.dispatchEvent(new MessageEvent("message", { data: { type: NOTIFICATION_CLICK, id } }));
        },
      };
      add(entry);
    },
    getNotifications: async ({ tag }: { tag: string }) =>
      shown.filter((s) => s.via === "worker" && s.tag === tag).map((s) => ({ close: () => remove(s) })),
  };
  replaceInBrowser(navigator, "serviceWorker", Object.assign(container, {
    getRegistration: async () => (serviceWorker ? registration : undefined),
  }));

  return {
    get shown() { return shown.map(({ title, body, tag, via }) => ({ title, body, tag, via })); },
    click: (title) => shown.find((s) => s.title === title)?.click(),
  };
};
