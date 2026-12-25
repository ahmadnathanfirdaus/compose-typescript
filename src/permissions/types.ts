import type { DeviceError } from "./device-error.ts";

export type PermissionStatus = "granted" | "denied" | "prompt" | "unsupported";
export type PermissionName =
  | "camera" | "microphone" | "geolocation" | "notifications" | "clipboard-read" | "persistent-storage" | "motion";

/** Returned by rememberPermissionState(). The fields are state, so reading them recomposes when the person changes the permission. */
export interface PermissionState {
  readonly name: PermissionName;
  /**
   * "prompt" also covers "the browser does not tell": some browsers do not know every name, and then only asking
   * gives the answer. The first composition always says "prompt" with isReady = false, to match the exported HTML.
   */
  readonly status: PermissionStatus;
  readonly isGranted: boolean;
  /** false until the status has been read. Show nothing about the permission before that. */
  readonly isReady: boolean;
  /** Refused or closed before, but asking again is possible. Explain why it is needed first. */
  readonly shouldShowRationale: boolean;
  /** Refused for good: only the settings of the browser can change it, and request() shows nothing. */
  readonly isPermanentlyDenied: boolean;
  /** Why the status is "unsupported": the browser lacks it, or the page is not on HTTPS. */
  readonly unsupportedReason: DeviceError | null;
  /** What went wrong in the last request() other than a refusal, e.g. no camera was found. */
  readonly error: DeviceError | null;
  /** Asks the person. Browsers only allow this from a click or key press. */
  request(): Promise<PermissionStatus>;
}

/** Returned by rememberMultiplePermissionsState(). */
export interface MultiplePermissionsState {
  readonly permissions: readonly PermissionState[];
  readonly allGranted: boolean;
  readonly isReady: boolean;
  /** Everything not granted yet, whatever the reason. */
  readonly revoked: readonly PermissionState[];
  readonly shouldShowRationale: boolean;
  /** Asks for everything not granted yet. Camera and microphone become one question. */
  request(): Promise<Partial<Record<PermissionName, PermissionStatus>>>;
}
