import type { PermissionName, PermissionStatus } from "./types.ts";

type Known = Exclude<PermissionStatus, "unsupported">;

/** How one permission is read and asked for. Everything here runs in the browser only, never while composing. */
export interface PermissionKind {
  /** Used in messages. */
  subject: string;
  /** Name in the Permissions API. Browsers that do not know it reject the query. */
  queryName: string;
  hasApi(): boolean;
  /** For permissions with a better source than the Permissions API, or a second one. null = still unknown. */
  read?(queried: Known | null): Known | null | Promise<Known | null>;
  /** false when the person refused. Has to call the browser right away: waiting first loses the click. */
  ask(): Promise<boolean>;
  /** Whether a refusal counts as final when the browser does not say. */
  refusalIsFinal?: boolean;
}

const askForMedia = async (constraints: MediaStreamConstraints): Promise<boolean> => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    for (const track of stream.getTracks()) track.stop();
  } catch (e) {
    // In use elsewhere: the person did agree, only the device is busy.
    if ((e as DOMException)?.name !== "NotReadableError") throw e;
  }
  return true;
};
export const askForCameraAndMicrophone = (): Promise<boolean> => askForMedia({ video: true, audio: true });

const hasMedia = () => Boolean(navigator.mediaDevices?.getUserMedia);
/** Browsers only reveal device names after permission was given. */
const readFromLabels = (kind: MediaDeviceKind) => async (queried: Known | null): Promise<Known | null> => {
  if (queried) return queried;
  const devices = (await navigator.mediaDevices.enumerateDevices?.()) ?? [];
  return devices.some((d) => d.kind === kind && d.label) ? "granted" : null;
};

interface AsksForMotion {
  requestPermission?(): Promise<"granted" | "denied" | "default">;
}
/** Only iPhone and iPad ask. One answer covers both motion and orientation. */
const motionGate = (): AsksForMotion | undefined =>
  [window.DeviceMotionEvent, window.DeviceOrientationEvent].find((e) => (e as AsksForMotion | undefined)?.requestPermission) as AsksForMotion | undefined;

export const PERMISSION_KINDS: Record<PermissionName, PermissionKind> = {
  camera: {
    subject: "the camera", queryName: "camera", hasApi: hasMedia,
    read: readFromLabels("videoinput"), ask: () => askForMedia({ video: true }),
  },
  microphone: {
    subject: "the microphone", queryName: "microphone", hasApi: hasMedia,
    read: readFromLabels("audioinput"), ask: () => askForMedia({ audio: true }),
  },
  geolocation: {
    subject: "your location", queryName: "geolocation", hasApi: () => Boolean(navigator.geolocation),
    // "Position unavailable" and a timeout come after the question, so those still mean yes.
    ask: () => new Promise((resolve) => navigator.geolocation.getCurrentPosition(
      () => resolve(true), (e) => resolve(e.code !== 1), { maximumAge: Infinity, timeout: 10_000 },
    )),
  },
  notifications: {
    subject: "notifications", queryName: "notifications", hasApi: () => "Notification" in window,
    read: () => (Notification.permission === "default" ? "prompt" : Notification.permission),
    ask: async () => (await Notification.requestPermission()) === "granted",
  },
  "clipboard-read": {
    subject: "reading the clipboard", queryName: "clipboard-read", hasApi: () => Boolean(navigator.clipboard?.readText),
    ask: async () => {
      await navigator.clipboard.readText();
      return true;
    },
  },
  "persistent-storage": {
    subject: "persistent storage", queryName: "persistent-storage", hasApi: () => Boolean(navigator.storage?.persist),
    read: async (queried) => ((await navigator.storage.persisted()) ? "granted" : queried === "granted" ? "prompt" : queried),
    ask: () => navigator.storage.persist(),
  },
  motion: {
    subject: "the motion sensor", queryName: "accelerometer", refusalIsFinal: true,
    hasApi: () => "DeviceMotionEvent" in window || "DeviceOrientationEvent" in window,
    read: (queried) => (motionGate() ? null : queried === "denied" ? "denied" : "granted"),
    ask: async () => {
      const gate = motionGate();
      return !gate || (await gate.requestPermission!()) === "granted";
    },
  },
};
