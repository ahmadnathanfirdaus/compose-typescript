import { deviceError, toDeviceError, type DeviceError } from "../permissions/device-error.ts";
import { notePermissionAnswer } from "../permissions/permission-answers.ts";
import { rememberPermissionState } from "../permissions/remember-permission.ts";
import type { PermissionState } from "../permissions/types.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { isAppleMobile, isRunningInstalled } from "./install-prompt.ts";
import { SUBSCRIPTION_CHANGED } from "./messages.ts";
import { onWorkerMessage } from "./service-worker.ts";

export interface PushSubscriptionOptions {
  /** The VAPID key of the server in base64url, or a function that fetches it. */
  publicKey: string | (() => Promise<string>);
  /** Sends the subscription to the server. Also runs once each time the app starts, because the server may have lost it. */
  save: (subscription: PushSubscriptionJSON) => Promise<unknown>;
  /** Tells the server to stop. */
  remove: (subscription: PushSubscriptionJSON) => Promise<unknown>;
  /** Who is signed in. Another person on the same device means saving again. */
  owner?: string | number;
}

export interface PushError {
  /**
   * - "needs-install": iPhone or iPad. Push only works once the site is on the home screen; see rememberInstallPrompt().
   * - "no-worker": the page has no service worker. It needs the `pwa` option of the plugin, and in dev also `pwa.dev`.
   * - "denied": refused. Only the settings of the browser can change that.
   * - "save-failed": the server did not take the subscription, or could not be reached. Trying again can help.
   * - "failed": the push service of the browser gave an error, or cannot be reached. Some private windows always do this.
   */
  readonly kind: "unsupported" | "insecure" | "needs-install" | "no-worker" | "denied" | "save-failed" | "failed";
  readonly message: string;
  readonly cause?: unknown;
}
const pushError = (kind: PushError["kind"], message: string, cause?: unknown): PushError => ({ kind, message, ...(cause !== undefined && { cause }) });
const fromDevice = ({ kind, message, cause }: DeviceError): PushError =>
  pushError(kind === "denied" || kind === "insecure" || kind === "unsupported" ? kind : "failed", message, cause);

const WORKER_WAIT_MS = 10_000;
const WORKER_MISSING = () => pushError("no-worker", "There is no service worker on this page, so push messages cannot arrive.");

const decodeKey = (key: string): Uint8Array<ArrayBuffer> => {
  const text = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(text, (c) => c.charCodeAt(0));
};
const isSameKey = (used: ArrayBuffer | null | undefined, key: Uint8Array): boolean => {
  if (!used) return true; // the browser does not tell
  const bytes = new Uint8Array(used);
  return bytes.length === key.length && bytes.every((b, i) => b === key[i]);
};

/** A worker that is still being installed counts: it may be the first visit. */
const findWorker = async (): Promise<ServiceWorkerRegistration | null> => {
  const { serviceWorker } = navigator;
  const timeout = new Promise<null>((resolve) => setTimeout(resolve, WORKER_WAIT_MS, null));
  return (await serviceWorker.getRegistration()) ? Promise.race([serviceWorker.ready, timeout]) : null;
};

/** What this visit already told the server, so moving between pages does not repeat it. */
let savedHere: string | null = null;

class PushSubscriptionModel {
  private readonly current = mutableStateOf<PushSubscription | null>(null);
  private readonly obstacle = mutableStateOf<PushError | null>(null);
  private readonly failure = mutableStateOf<PushError | null>(null);
  private readonly ready = mutableStateOf(false);
  private readonly busy = mutableStateOf(false);

  constructor(private readonly permission: PermissionState, private readonly options: { readonly value: PushSubscriptionOptions }) {}

  /** false until the browser was asked. Show nothing about push before that. */
  get isReady(): boolean { return this.ready.value && this.permission.isReady; }
  /** Why push cannot work here, e.g. "needs-install" on an iPhone. null when it can. */
  get unsupportedReason(): PushError | null { return this.obstacle.value; }
  get isSupported(): boolean { return this.isReady && !this.obstacle.value; }
  /** This browser receives messages. */
  get isSubscribed(): boolean { return this.current.value !== null && this.permission.isGranted; }
  /** Refused for good. subscribe() would show nothing. */
  get isDenied(): boolean { return this.permission.isPermanentlyDenied; }
  /** subscribe() or unsubscribe() is running. */
  get isBusy(): boolean { return this.busy.value; }
  /** What went wrong last. */
  get error(): PushError | null { return this.failure.value; }

  /** Asks for permission when needed, subscribes, and saves. Call it from a click. true when messages will arrive. */
  readonly subscribe = (): Promise<boolean> => this.run(async () => {
    // The question comes first, before any waiting: browsers only show it right after a click.
    if (!this.permission.isGranted) {
      const status = await this.permission.request();
      if (status !== "granted") throw this.permission.error ? fromDevice(this.permission.error) : fromDevice(deviceError("denied", "notifications"));
    }
    const [worker, key] = await Promise.all([findWorker(), this.publicKey()]);
    if (!worker) throw WORKER_MISSING();
    let subscription = await worker.pushManager.getSubscription();
    if (subscription && !isSameKey(subscription.options?.applicationServerKey, key)) {
      await this.drop(subscription);
      subscription = null;
    }
    const isNew = !subscription;
    subscription ??= await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    try {
      await this.save(subscription);
    } catch (error) {
      // Otherwise the browser would say "on" while the server knows nothing.
      if (isNew) await subscription.unsubscribe().catch(() => {});
      throw error;
    }
    this.current.value = subscription;
    return true;
  });

  /** Stops the messages. Also call it, or clean up on the server, when the person signs out. */
  readonly unsubscribe = (): Promise<boolean> => this.run(async () => {
    const subscription = this.current.value ?? (await (await findWorker())?.pushManager.getSubscription()) ?? null;
    if (subscription) await this.drop(subscription);
    this.current.value = null;
    return true;
  });

  private async publicKey(): Promise<Uint8Array<ArrayBuffer>> {
    const { publicKey } = this.options.value;
    try {
      return decodeKey(typeof publicKey === "string" ? publicKey : await publicKey());
    } catch (cause) {
      throw pushError("save-failed", "The public key of the server could not be read.", cause);
    }
  }
  private async save(subscription: PushSubscription): Promise<void> {
    const { save, owner } = this.options.value;
    try {
      await save(subscription.toJSON());
      savedHere = `${owner} ${subscription.endpoint}`;
    } catch (cause) {
      throw pushError("save-failed", "The server did not save the subscription.", cause);
    }
  }
  private async drop(subscription: PushSubscription): Promise<void> {
    savedHere = null;
    // When the server cannot be told, the push service tells it later that this address is gone.
    await this.options.value.remove(subscription.toJSON()).catch(() => {});
    await subscription.unsubscribe();
  }

  private async run(work: () => Promise<boolean>): Promise<boolean> {
    if (this.busy.value) return false;
    this.busy.value = true;
    this.failure.value = this.obstacle.value;
    try {
      return !this.obstacle.value && (await work());
    } catch (e) {
      const isPushError = typeof (e as PushError)?.kind === "string" && !(e instanceof Error);
      this.failure.value = isPushError ? (e as PushError) : this.describe(e);
      return false;
    } finally {
      this.busy.value = false;
    }
  }
  private describe(cause: unknown): PushError {
    if ((cause as DOMException)?.name === "NotAllowedError") {
      notePermissionAnswer("notifications", "denied");
      return fromDevice(toDeviceError(cause, "notifications"));
    }
    return pushError("failed", "The browser could not subscribe to push messages. Try again later.", cause);
  }

  private findObstacle(): PushError | null {
    if (!window.isSecureContext) return pushError("insecure", "Push messages only work over HTTPS.");
    if ("PushManager" in window && "serviceWorker" in navigator && "Notification" in window) return null;
    return isAppleMobile() && !isRunningInstalled()
      ? pushError("needs-install", "On an iPhone or iPad, push messages only arrive after adding the site to the home screen.")
      : pushError("unsupported", "This browser does not support push messages.");
  }

  readonly enter = (): (() => void) | void => {
    let hasLeft = false;
    this.obstacle.value = this.findObstacle();
    if (this.obstacle.value) {
      this.ready.value = true;
      return;
    }
    const look = async (known?: ServiceWorkerRegistration) => {
      try {
        const worker = known ?? (await findWorker());
        const subscription = (await worker?.pushManager.getSubscription()) ?? null;
        if (hasLeft) return;
        this.current.value = subscription;
        this.obstacle.value = worker ? null : WORKER_MISSING();
        // On the very first visit the worker is only registered after the page has loaded.
        if (!worker) void navigator.serviceWorker.ready.then((registered) => { if (!hasLeft) void look(registered); });
      } catch (cause) {
        if (!hasLeft) this.failure.value = this.describe(cause);
      } finally {
        if (!hasLeft) this.ready.value = true;
      }
      const subscription = this.current.value;
      const { publicKey } = this.options.value;
      if (!hasLeft && subscription && typeof publicKey === "string" && !isSameKey(subscription.options?.applicationServerKey, decodeKey(publicKey))) {
        // The server has a new key, and messages signed with it would not arrive. The person already agreed, so this asks nothing.
        this.current.value = null;
        await this.subscribe();
        return;
      }
      if (hasLeft || !subscription || savedHere === `${this.options.value.owner} ${subscription.endpoint}`) return;
      await this.save(subscription).catch((error: PushError) => { this.failure.value = error; });
    };
    void look();
    const stop = onWorkerMessage(SUBSCRIPTION_CHANGED, () => void look());
    return () => {
      hasLeft = true;
      stop();
    };
  };
}
export type PushSubscriptionState = Omit<PushSubscriptionModel, "enter">;

/**
 * Push messages, which arrive while the site is closed. Needs the `pwa` option of the plugin.
 *
 *   const push = rememberPushSubscription({ publicKey, save: api.subscribe, remove: api.unsubscribe, owner: me.id });
 *   if (push.unsupportedReason?.kind === "needs-install") Text("Add the app to your home screen first.");
 *   else Switch({ checked: push.isSubscribed, onCheckedChange: (on) => void (on ? push.subscribe() : push.unsubscribe()) });
 */
export const rememberPushSubscription = (options: PushSubscriptionOptions): PushSubscriptionState => {
  const permission = rememberPermissionState("notifications");
  const latest = rememberUpdatedState(options);
  const model = remember(permission, () => new PushSubscriptionModel(permission, latest));
  DisposableEffect(model, options.owner, model.enter);
  return model;
};

/** For tests: as if the page was just opened. */
export const forgetSavedSubscription = (): void => {
  savedHere = null;
};
