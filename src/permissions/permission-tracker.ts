import { mutableStateOf } from "../runtime/state.ts";
import { structuralEqualityPolicy } from "../runtime/state-policy.ts";
import { deviceError, findObstacle, toDeviceError, type DeviceError } from "./device-error.ts";
import { answerFor, forgetAnswer, notePermissionAnswer, onPermissionAnswer, wasRefused } from "./permission-answers.ts";
import { PERMISSION_KINDS, askForCameraAndMicrophone, type PermissionKind } from "./permission-kinds.ts";
import type { PermissionName, PermissionStatus } from "./types.ts";

export interface PermissionSnapshot {
  status: PermissionStatus;
  isReady: boolean;
  /** Asked before without success. */
  refused: boolean;
  unsupportedReason: DeviceError | null;
}
export const UNREAD: PermissionSnapshot = { status: "prompt", isReady: false, refused: false, unsupportedReason: null };

type BrowserStatus = Exclude<PermissionStatus, "unsupported">;

/** Follows one permission for the whole page. Every composable that uses the permission shares it. */
export class PermissionTracker {
  readonly snapshot = mutableStateOf(UNREAD, structuralEqualityPolicy());
  readonly error = mutableStateOf<DeviceError | null>(null);
  private readonly kind: PermissionKind;
  private users = 0;
  private turn = 0;
  private watched: EventTarget | null = null;
  private stopListening: (() => void) | null = null;
  private asking: Promise<PermissionStatus> | null = null;

  constructor(readonly name: PermissionName) {
    this.kind = PERMISSION_KINDS[name];
  }

  join(): () => void {
    if (this.users++ === 0) this.start();
    return () => {
      if (--this.users === 0) this.stop();
    };
  }

  private start(): void {
    const stopAnswers = onPermissionAnswer((name) => {
      if (name === this.name) void this.read();
    });
    document.addEventListener("visibilitychange", this.onReturn);
    this.stopListening = () => {
      stopAnswers();
      document.removeEventListener("visibilitychange", this.onReturn);
    };
    void this.read();
  }

  private stop(): void {
    this.turn++;
    this.stopListening?.();
    this.watch(null);
  }

  /** Not every browser reports changes, and the settings of the system never do. */
  private readonly onReturn = (): void => {
    if (document.visibilityState !== "visible") return;
    if (answerFor(this.name) === "denied") forgetAnswer(this.name);
    void this.read();
  };

  /** The browser's own word is newer than the answer we remember. */
  private readonly onBrowserChange = (): void => {
    forgetAnswer(this.name);
    void this.read();
  };

  private watch(target: EventTarget | null): void {
    this.watched?.removeEventListener("change", this.onBrowserChange);
    this.watched = target;
    target?.addEventListener("change", this.onBrowserChange);
  }

  private async query(turn: number): Promise<BrowserStatus | null> {
    try {
      const status = await navigator.permissions.query({ name: this.kind.queryName as globalThis.PermissionName });
      if (turn === this.turn && this.users) this.watch(status);
      return status.state;
    } catch {
      return null; // no Permissions API, or a name this browser does not know
    }
  }

  async read(): Promise<PermissionStatus> {
    const turn = ++this.turn;
    const { kind } = this;
    const unsupportedReason = findObstacle(kind.subject, kind.hasApi);
    let status: PermissionStatus = "unsupported";
    if (!unsupportedReason) {
      let known = await this.query(turn);
      try {
        if (kind.read) known = await kind.read(known);
      } catch {
        // The second source failed; what the browser said still counts.
      }
      status = this.combine(known);
    }
    if (turn === this.turn) {
      this.snapshot.value = {
        status, isReady: true, refused: status === "prompt" && wasRefused(this.name), unsupportedReason,
      };
    }
    return status;
  }

  private combine(known: BrowserStatus | null): BrowserStatus {
    const answer = answerFor(this.name);
    // Some browsers keep saying "prompt" after a yes that lasts for this visit.
    if (answer === "granted" && known !== "denied") return "granted";
    // A site that is allowed can still be blocked by the settings of the system.
    if (answer === "denied" && (known === "granted" || (known === null && this.kind.refusalIsFinal))) return "denied";
    return known ?? "prompt";
  }

  /** Two buttons for the same permission give one question. */
  request(): Promise<PermissionStatus> {
    return (this.asking ??= this.ask(() => this.kind.ask()).finally(() => (this.asking = null)));
  }

  private async ask(question: () => Promise<boolean>): Promise<PermissionStatus> {
    if (findObstacle(this.kind.subject, this.kind.hasApi)) return this.read();
    try {
      this.settle(await question());
    } catch (e) {
      this.fail(e);
    }
    return this.read();
  }

  settle(granted: boolean): void {
    this.error.value = null;
    notePermissionAnswer(this.name, granted ? "granted" : "denied");
  }

  fail(cause: unknown): void {
    const error = toDeviceError(cause, this.kind.subject);
    if (error.kind === "denied") this.settle(false);
    else this.error.value = error.kind === "unknown" ? deviceError("unknown", `the permission for ${this.kind.subject}`, cause) : error;
  }
}

const trackers = new Map<PermissionName, PermissionTracker>();
export const trackerFor = (name: PermissionName): PermissionTracker => {
  let tracker = trackers.get(name);
  if (!tracker) trackers.set(name, (tracker = new PermissionTracker(name)));
  return tracker;
};

/** For tests: the next screen starts without knowing anything. */
export const resetTrackers = (): void => {
  for (const tracker of trackers.values()) {
    tracker.snapshot.value = UNREAD;
    tracker.error.value = null;
  }
};

/** One question for both. When one of the two is missing on the device, each is asked for on its own. */
const requestCameraAndMicrophone = async (): Promise<PermissionStatus[]> => {
  const both = [trackerFor("camera"), trackerFor("microphone")];
  try {
    const granted = await askForCameraAndMicrophone();
    for (const tracker of both) tracker.settle(granted);
  } catch (e) {
    if (toDeviceError(e, "").kind !== "denied") return Promise.all(both.map((tracker) => tracker.request()));
    for (const tracker of both) tracker.fail(e);
  }
  return Promise.all(both.map((tracker) => tracker.read()));
};

/** All questions start within the same click: a click no longer counts once the first answer took a while. */
export const requestPermissions = async (names: readonly PermissionName[]): Promise<Partial<Record<PermissionName, PermissionStatus>>> => {
  const joined = names.includes("camera") && names.includes("microphone") && Boolean(navigator.mediaDevices?.getUserMedia);
  const media: PermissionName[] = joined ? ["camera", "microphone"] : [];
  const rest = names.filter((name) => !media.includes(name));
  const [mediaStatuses, restStatuses] = await Promise.all([
    joined ? requestCameraAndMicrophone() : [],
    Promise.all(rest.map((name) => trackerFor(name).request())),
  ]);
  return Object.fromEntries([
    ...media.map((name, i) => [name, mediaStatuses[i]]),
    ...rest.map((name, i) => [name, restStatuses[i]]),
  ]);
};
