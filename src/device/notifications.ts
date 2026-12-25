import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { toDeviceError, type DeviceError } from "../permissions/device-error.ts";
import { rememberPermissionState } from "../permissions/remember-permission.ts";
import type { PermissionState } from "../permissions/types.ts";
import { NOTIFICATION_CLICK } from "./notification-click.ts";

export interface NotificationContent {
  title: string;
  body?: string;
  /** Address of a square picture. */
  icon?: string;
  /** Small one-color picture for the status bar on Android. */
  badge?: string;
  /** A new notification replaces an older one with the same tag. */
  tag?: string;
  silent?: boolean;
  /** Stays until the person closes it, where the browser supports that. */
  requireInteraction?: boolean;
  /** Opened by the service worker when the site is no longer open. */
  url?: string;
  /** Runs after the tab came to the front, as long as the page is still open. */
  onClick?: () => void;
}

export { NOTIFICATION_CLICK };
interface ClickMessage {
  type: typeof NOTIFICATION_CLICK;
  id: string;
}

/** Notifications outlive the composable that showed them, so their click handlers belong to the page. */
const clickHandlers = new Map<string, () => void>();
let nextId = 0;
let listeningTo: ServiceWorkerContainer | null = null;
const listenForClicks = (): void => {
  if (listeningTo === navigator.serviceWorker) return;
  listeningTo = navigator.serviceWorker;
  listeningTo.addEventListener("message", ({ data, ports }: MessageEvent<ClickMessage | undefined>) => {
    // The worker asks every open page, and only one of them showed this notification.
    if (data?.type !== NOTIFICATION_CLICK || !clickHandlers.has(data.id)) return;
    ports?.[0]?.postMessage(true);
    window.focus();
    clickHandlers.get(data.id)?.();
    clickHandlers.delete(data.id);
  });
};

/** Only a worker that is running can show notifications. */
const activeWorker = async (): Promise<ServiceWorkerRegistration | null> => {
  const registration = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
  return registration?.active ? registration : null;
};

const open = new Set<Notification>();
const showFromPage = (title: string, options: NotificationOptions, onClick?: () => void): void => {
  const notification = new Notification(title, options);
  // Without a reference the browser may clean it up, together with its click handler.
  open.add(notification);
  notification.onclose = () => open.delete(notification);
  notification.onclick = () => {
    window.focus();
    notification.close();
    onClick?.();
  };
};

class NotificationsState {
  private readonly failure = mutableStateOf<DeviceError | null>(null);

  /** Ask with permission.request() from a click, at a moment when the person expects it. */
  constructor(readonly permission: PermissionState) {}

  /** false until mounted. On iPhone and iPad only true after the site was added to the home screen. */
  get isSupported(): boolean { return this.permission.isReady && this.permission.status !== "unsupported"; }
  get unsupportedReason(): DeviceError | null { return this.permission.unsupportedReason; }
  get error(): DeviceError | null { return this.failure.value; }

  /** Shows a notification of the system. Does not ask for permission; false when it could not be shown. */
  readonly show = async ({ title, url, onClick, ...options }: NotificationContent): Promise<boolean> => {
    this.failure.value = this.permission.unsupportedReason;
    if (this.failure.value) return false;
    try {
      if (!("Notification" in window)) throw new DOMException("Notification", "NotSupportedError");
      if (Notification.permission !== "granted") throw new DOMException("Notification", "NotAllowedError");
      // Two tabs of the site must not use the same one.
      const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${++nextId}`;
      const data = { composeTsId: id, url };
      const worker = await activeWorker();
      if (worker) {
        if (onClick) {
          clickHandlers.set(id, onClick);
          listenForClicks();
        }
        await worker.showNotification(title, { ...options, data });
      } else {
        // Throws in Chrome on Android, which only allows the way through a service worker.
        showFromPage(title, { ...options, data }, onClick);
      }
      return true;
    } catch (e) {
      const unsupported = e instanceof TypeError ? new DOMException(e.message, "NotSupportedError") : e;
      this.failure.value = toDeviceError(unsupported, "notifications");
      return false;
    }
  };

  /** Takes back what is still shown, e.g. after the message was read. */
  readonly close = async (tag: string): Promise<void> => {
    for (const notification of [...open]) if (notification.tag === tag) notification.close();
    for (const notification of (await (await activeWorker())?.getNotifications({ tag })) ?? []) notification.close();
  };
}
export type { NotificationsState };

export const rememberNotifications = (): NotificationsState => {
  const permission = rememberPermissionState("notifications");
  return remember(permission, () => new NotificationsState(permission));
};
