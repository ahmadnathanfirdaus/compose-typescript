/** Fakes for tests of apps. They replace the browser underneath, so the app itself does not have to change. */
import { replaceInBrowser, restoreBrowser } from "./replace-browser.ts";
import type { PermissionName, PermissionStatus } from "./types.ts";

export { replaceInBrowser, restoreBrowser };

/** "dismissed": the person closed the question, so it can be asked again. */
export type FakeAnswer = "granted" | "denied" | "dismissed";
type Known = Exclude<PermissionStatus, "unsupported">;

export interface FakePermissions {
  /** Every question the person saw, in order. */
  readonly asked: PermissionName[];
  /** What the person answers from now on. Default: "granted" */
  answer(name: PermissionName, answer: FakeAnswer): void;
  /** As if the person changed it in the settings of the browser. */
  set(name: PermissionName, status: Known): void;
  statusOf(name: PermissionName): PermissionStatus;
  /** Used by the device fakes: shows the question if needed, and tells whether the feature may be used. */
  ask(name: PermissionName): Promise<boolean>;
}
export interface FakePermissionsOptions {
  /** Names the Permissions API of this browser does not know, like "clipboard-read" in Safari. */
  unknownNames?: PermissionName[];
  /** As if the page is on http. */
  insecure?: boolean;
}

export const refusal = (): DOMException => new DOMException("Refused", "NotAllowedError");
const QUERY_NAMES: Partial<Record<string, PermissionName>> = { accelerometer: "motion" };

/**
 * Permissions that behave like a browser. Everything starts as "prompt" unless given.
 *
 *   const permissions = createFakePermissions({ camera: "denied" });
 *   afterEach(restoreBrowser);
 */
export const createFakePermissions = (
  initial: Partial<Record<PermissionName, PermissionStatus>> = {}, { unknownNames = [], insecure = false }: FakePermissionsOptions = {},
): FakePermissions => {
  const statuses = new Map(Object.entries(initial) as [PermissionName, PermissionStatus][]);
  const answers = new Map<PermissionName, FakeAnswer>();
  const watched = new Map<PermissionName, Set<EventTarget & { state: Known }>>();
  const asked: PermissionName[] = [];
  const statusOf = (name: PermissionName) => statuses.get(name) ?? "prompt";

  const set = (name: PermissionName, status: Known) => {
    if (statusOf(name) === status) return;
    statuses.set(name, status);
    for (const target of watched.get(name) ?? []) {
      target.state = status;
      target.dispatchEvent(new Event("change"));
    }
  };
  const ask = async (name: PermissionName) => {
    if (statusOf(name) === "prompt") {
      asked.push(name);
      const answer = answers.get(name) ?? "granted";
      await Promise.resolve();
      if (answer === "dismissed") return false;
      set(name, answer);
    }
    return statusOf(name) === "granted";
  };
  const askOrThrow = async (name: PermissionName) => {
    if (!(await ask(name))) throw refusal();
  };

  const query = async ({ name: queryName }: { name: string }) => {
    const name = QUERY_NAMES[queryName] ?? (queryName as PermissionName);
    const state = statusOf(name);
    if (state === "unsupported" || unknownNames.includes(name)) throw new TypeError(`Unknown permission: ${queryName}`);
    const target = Object.assign(new EventTarget(), { state });
    watched.set(name, (watched.get(name) ?? new Set()).add(target));
    return target;
  };

  /** The smallest browser that can ask. The device fakes replace these with complete ones. */
  const browser: Record<PermissionName, () => [target: object, name: string, value: unknown]> = {
    camera: () => [navigator, "mediaDevices", {
      getUserMedia: async ({ video, audio }: MediaStreamConstraints) => {
        if (video) await askOrThrow("camera");
        if (audio) await askOrThrow("microphone");
        return { getTracks: () => [] };
      },
      enumerateDevices: async () => [],
    }],
    microphone: () => browser.camera(),
    geolocation: () => [navigator, "geolocation", {
      getCurrentPosition: (done: () => void, fail: (e: { code: number }) => void) =>
        void ask("geolocation").then((granted) => (granted ? done() : fail({ code: 1 }))),
    }],
    notifications: () => [window, "Notification", class {
      static get permission() {
        const status = statusOf("notifications");
        return status === "prompt" ? "default" : status;
      }
      static requestPermission = async () => ((await ask("notifications")) ? "granted" : "denied");
    }],
    "clipboard-read": () => [navigator, "clipboard", { readText: () => askOrThrow("clipboard-read").then(() => "") }],
    "persistent-storage": () => [navigator, "storage", {
      persisted: async () => statusOf("persistent-storage") === "granted", persist: () => ask("persistent-storage"),
    }],
    // Only iPhones ask for this one, so the question exists only when a test is about it.
    motion: () => [window, "DeviceMotionEvent", Object.assign(class extends Event {}, ["prompt", "denied"].includes(statuses.get("motion") ?? "") && {
      requestPermission: async () => ((await ask("motion")) ? "granted" : "denied"),
    })],
  };
  replaceInBrowser(window, "isSecureContext", !insecure);
  replaceInBrowser(navigator, "permissions", { query });
  for (const name of Object.keys(browser) as PermissionName[]) {
    if (name === "microphone") continue;
    const [target, property, value] = browser[name]();
    const isMissing = statusOf(name) === "unsupported" || (name === "camera" && statusOf("microphone") === "unsupported");
    replaceInBrowser(target, property, isMissing ? undefined : value);
    if (name === "motion" && isMissing) replaceInBrowser(window, "DeviceOrientationEvent", undefined);
  }

  return { asked, answer: (name, answer) => void answers.set(name, answer), set, statusOf, ask };
};
