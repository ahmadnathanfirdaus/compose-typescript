import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderComposable, type Composition, type Content } from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import { forgetAllAnswers } from "../src/permissions/permission-answers.ts";
import { replaceInBrowser, restoreBrowser } from "../src/permissions/replace-browser.ts";
import {
  clearStoredData, rememberAppBadge, rememberAppUpdate, rememberInstallPrompt, rememberPushSubscription, rememberQueuedRequests,
  type AppUpdate, type InstallPrompt, type PushSubscriptionOptions, type PushSubscriptionState,
} from "../src/pwa/index.ts";
import { connectServiceWorker } from "../src/pwa/connect.ts";
import { forgetSavedSubscription } from "../src/pwa/push-subscription.ts";
import { workerState } from "../src/pwa/service-worker.ts";
import type { Router } from "../src/router/router.ts";
import { collectListeners, settle } from "./fake-history.ts";

class FakeWorker extends EventTarget {
  messages: { type: string }[] = [];
  answers = (_message: { type: string }): unknown => undefined;
  constructor(public state: ServiceWorkerState) { super(); }
  postMessage(message: { type: string }, transfer?: MessagePort[]) {
    this.messages.push(message);
    const answer = this.answers(message);
    if (answer !== undefined) transfer?.[0].postMessage(answer);
  }
  become(state: ServiceWorkerState) { this.state = state; this.dispatchEvent(new Event("statechange")); }
}
class FakeSubscription {
  constructor(readonly endpoint: string, readonly options: { applicationServerKey: ArrayBuffer | null }, private readonly owner: { subscription: FakeSubscription | null }) {}
  toJSON = () => ({ endpoint: this.endpoint, keys: { p256dh: "p", auth: "a" } });
  unsubscribe = async () => { this.owner.subscription = null; return true; };
}
class FakePush {
  subscription: FakeSubscription | null = null;
  problem: DOMException | null = null;
  made = 0;
  getSubscription = async () => this.subscription;
  subscribe = async ({ applicationServerKey }: { applicationServerKey: Uint8Array<ArrayBuffer> }) => {
    if (this.problem) throw this.problem;
    return (this.subscription = new FakeSubscription(`https://push.test/${++this.made}`, { applicationServerKey: applicationServerKey.buffer }, this));
  };
}

let container: EventTarget & { controller: FakeWorker | null; ready: Promise<unknown>; register: () => Promise<unknown>; getRegistration: () => Promise<unknown> };
let registration: EventTarget & { active: FakeWorker | null; waiting: FakeWorker | null; installing: FakeWorker | null; pushManager: FakePush; update: () => Promise<void> };
let permission: NotificationPermission;
let answer: NotificationPermission;
let app: Composition | undefined;
let forgetListeners: () => void;
const reload = vi.fn();

beforeEach(() => {
  forgetListeners = collectListeners();
  [permission, answer] = ["default", "granted"];
  registration = Object.assign(new EventTarget(), {
    active: new FakeWorker("activated"), waiting: null, installing: null, pushManager: new FakePush(), update: vi.fn(async () => {}),
  });
  container = Object.assign(new EventTarget(), {
    controller: registration.active, ready: Promise.resolve(registration), register: vi.fn(async () => registration), getRegistration: async () => registration,
  });
  replaceInBrowser(navigator, "serviceWorker", container);
  replaceInBrowser(window, "PushManager", class {});
  replaceInBrowser(window, "isSecureContext", true);
  replaceInBrowser(window, "Notification", { get permission() { return permission; }, requestPermission: async () => (permission = answer) });
  replaceInBrowser(navigator, "permissions", undefined);
  vi.spyOn(location, "reload").mockImplementation(reload);
  reload.mockClear();
  forgetSavedSubscription();
  workerState.isUpdateReady.value = false;
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  forgetListeners();
  restoreBrowser();
  vi.restoreAllMocks();
});
const show = (content: Content) => {
  const box = document.createElement("div");
  app = renderComposable(box, content);
  return box;
};

describe("rememberPushSubscription", () => {
  let push: PushSubscriptionState;
  const save = vi.fn(async (_subscription: PushSubscriptionJSON): Promise<unknown> => undefined);
  const remove = vi.fn(async (_subscription: PushSubscriptionJSON): Promise<unknown> => undefined);
  beforeEach(() => { save.mockReset(); remove.mockReset(); });
  const open = async (options: Partial<PushSubscriptionOptions> = {}) => {
    const box = show(() => {
      push = rememberPushSubscription({ publicKey: "AQID", save, remove, ...options });
      Text(`${push.isReady} ${push.isSupported} ${push.isSubscribed} ${push.error?.kind ?? push.unsupportedReason?.kind ?? "fine"}`);
    });
    const first = box.textContent;
    await settle();
    return { box, first };
  };

  it("asks, subscribes with the key of the server, and saves", async () => {
    const { box, first } = await open({ publicKey: async () => "AQID" });
    expect(first).toBe("false false false fine"); // the same as in exported HTML
    expect(box.textContent).toBe("true true false fine");
    expect(await push.subscribe()).toBe(true);
    await settle();
    expect(box.textContent).toBe("true true true fine");
    expect(save.mock.calls[0][0]).toEqual({ endpoint: "https://push.test/1", keys: { p256dh: "p", auth: "a" } });
    expect([...new Uint8Array(registration.pushManager.subscription!.options.applicationServerKey!)]).toEqual([1, 2, 3]);
    expect(await push.unsubscribe()).toBe(true);
    await settle();
    expect(box.textContent).toBe("true true false fine");
    expect(remove).toHaveBeenCalledTimes(1);
    expect(registration.pushManager.subscription).toBeNull();
  });

  it("says why it did not work, and leaves nothing half done", async () => {
    answer = "denied";
    const { box } = await open();
    expect(await push.subscribe()).toBe(false);
    await settle();
    expect(box.textContent).toBe("true true false denied");
    expect(push.isDenied).toBe(true);
    app!.dispose();

    permission = "granted";
    forgetAllAnswers();
    await open();
    save.mockRejectedValueOnce(new Error("server down"));
    expect(await push.subscribe()).toBe(false);
    expect(push.error).toMatchObject({ kind: "save-failed" });
    expect(registration.pushManager.subscription).toBeNull();
    registration.pushManager.problem = new DOMException("no push service", "AbortError");
    expect(await push.subscribe()).toBe(false);
    expect(push.error?.kind).toBe("failed");
  });

  it("saves again once per visit and per person, because the server may have forgotten", async () => {
    permission = "granted";
    await registration.pushManager.subscribe({ applicationServerKey: new Uint8Array([1, 2, 3]) });
    await open({ owner: 1 });
    expect(push.isSubscribed).toBe(true);
    expect(save).toHaveBeenCalledTimes(1);
    app!.dispose();
    await open({ owner: 1 });
    expect(save).toHaveBeenCalledTimes(1);
    app!.dispose();
    await open({ owner: 2 });
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("follows a new subscription of the browser and a new key of the server", async () => {
    permission = "granted";
    await registration.pushManager.subscribe({ applicationServerKey: new Uint8Array([1, 2, 3]) });
    await open();
    await registration.pushManager.subscribe({ applicationServerKey: new Uint8Array([1, 2, 3]) });
    container.dispatchEvent(new MessageEvent("message", { data: { type: "compose-typescript:subscription-changed" } }));
    await settle();
    expect(save.mock.calls.map(([s]) => s.endpoint)).toEqual(["https://push.test/1", "https://push.test/2"]);
    app!.dispose();
    await open({ publicKey: "BAUG" });
    expect(remove).toHaveBeenCalledTimes(1);
    expect(save.mock.calls.at(-1)![0].endpoint).toBe("https://push.test/3");
    expect(push.isSubscribed).toBe(true);
  });

  it("explains what is missing", async () => {
    const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
    replaceInBrowser(window, "PushManager", undefined);
    expect((await open()).box.textContent).toBe("true false false unsupported");
    app!.dispose();
    replaceInBrowser(navigator, "userAgent", phone);
    expect((await open()).box.textContent).toBe("true false false needs-install");
    expect(await push.subscribe()).toBe(false);
    app!.dispose();
    replaceInBrowser(window, "isSecureContext", false);
    expect((await open()).box.textContent).toBe("true false false insecure");
    app!.dispose();
    replaceInBrowser(window, "isSecureContext", true);
    replaceInBrowser(window, "PushManager", class {});
    container.getRegistration = async () => undefined;
    container.ready = new Promise(() => {});
    expect((await open()).box.textContent).toBe("true false false no-worker");
  });

  it("notices a worker that is registered after the page was shown, as on the first visit", async () => {
    let start = () => {};
    container.getRegistration = async () => undefined;
    container.ready = new Promise((resolve) => { start = () => resolve(registration); });
    const { box } = await open();
    expect(box.textContent).toBe("true false false no-worker");
    start();
    await vi.waitFor(() => expect(box.textContent).toBe("true true false fine"));
  });
});

describe("the service worker of an app", () => {
  const navigate = vi.fn();
  const connect = async () => {
    navigate.mockClear();
    connectServiceWorker({ navigate } as unknown as Router);
    if (document.readyState !== "complete") dispatchEvent(new Event("load"));
    await settle();
  };

  it("tells when a new version waits, and starts it when the person agrees", async () => {
    await connect();
    let update!: AppUpdate;
    show(() => { update = rememberAppUpdate(); });
    expect(update.isReady).toBe(false);
    const next = (registration.installing = new FakeWorker("installing"));
    registration.dispatchEvent(new Event("updatefound"));
    [registration.installing, registration.waiting] = [null, next];
    next.become("installed");
    expect(update.isReady).toBe(true);
    const applied = update.apply();
    await settle();
    expect(next.messages).toEqual([{ type: "compose-typescript:apply-update" }]);
    expect(reload).not.toHaveBeenCalled();
    next.become("activated");
    await applied;
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does not call the first worker an update", async () => {
    container.controller = null;
    registration.waiting = new FakeWorker("installed");
    await connect();
    container.dispatchEvent(new Event("controllerchange"));
    expect(workerState.isUpdateReady.value).toBe(false);
    container.dispatchEvent(new Event("controllerchange"));
    expect(workerState.isUpdateReady.value).toBe(true);
  });

  it("opens the page of a push message without loading the app again, on this site only", async () => {
    await connect();
    const send = (href: string) => container.dispatchEvent(new MessageEvent("message", { data: { type: "compose-typescript:open-page", href } }));
    send(`${location.origin}/messages/5`);
    send("https://elsewhere.test/");
    expect(navigate.mock.calls).toEqual([[`${location.origin}/messages/5`]]);
  });

  it("sends waiting requests when the connection is back, and counts them", async () => {
    registration.active!.answers = ({ type }) => (type === "compose-typescript:send-queue" ? 2 : true);
    await connect();
    const box = show(() => Text(String(rememberQueuedRequests().count)));
    await settle();
    expect(box.textContent).toBe("2");
    registration.active!.answers = () => 0;
    dispatchEvent(new Event("online"));
    await settle();
    expect(box.textContent).toBe("0");
    await clearStoredData();
    expect(registration.active!.messages.at(-1)).toEqual({ type: "compose-typescript:clear-data" });
  });
});

describe("rememberInstallPrompt", () => {
  let prompt: InstallPrompt;
  const open = () => { show(() => { prompt = rememberInstallPrompt(); }); };

  it("keeps the question of the browser until it is wanted", async () => {
    connectServiceWorker({} as Router);
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: vi.fn(async () => {}), userChoice: Promise.resolve({ outcome: "accepted" }) });
    dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    open();
    expect([prompt.canInstall, prompt.guide]).toEqual([true, null]);
    expect(await prompt.install()).toBe("accepted");
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(prompt.canInstall).toBe(false);
    expect(await prompt.install()).toBe("unavailable");
  });

  it("knows the steps on devices without a question", () => {
    const guides: [string, string | null][] = [
      ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", "ios"],
      ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0", "ios-open-safari"],
      ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15", "mac-safari"],
      ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36", null],
    ];
    for (const [userAgent, guide] of guides) {
      replaceInBrowser(navigator, "userAgent", userAgent);
      open();
      expect(prompt.guide, userAgent).toBe(guide);
      app!.dispose();
    }
  });
});

describe("rememberAppBadge", () => {
  it("shows the count on the icon, and nothing for 0", async () => {
    const calls: string[] = [];
    replaceInBrowser(navigator, "setAppBadge", async (n: number) => void calls.push(`set ${n}`));
    replaceInBrowser(navigator, "clearAppBadge", async () => void calls.push("clear"));
    for (const count of [3, 0]) {
      show(() => { rememberAppBadge(count); });
      await settle();
      app!.dispose();
    }
    expect(calls).toEqual(["set 3", "clear"]);
  });
});
