import { key } from "../runtime/composer.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { UNREAD, requestPermissions, trackerFor, type PermissionTracker } from "./permission-tracker.ts";
import type { MultiplePermissionsState, PermissionName, PermissionState } from "./types.ts";

class TrackedPermission implements PermissionState {
  private readonly tracker: PermissionTracker;
  /** What the tracker already knows only counts after mounting, so the first composition is the same as in the export. */
  private readonly entered = mutableStateOf(false);

  constructor(readonly name: PermissionName) {
    this.tracker = trackerFor(name);
  }
  private get now() { return this.entered.value ? this.tracker.snapshot.value : UNREAD; }

  get status() { return this.now.status; }
  get isGranted() { return this.now.status === "granted"; }
  get isReady() { return this.now.isReady; }
  get shouldShowRationale() { return this.now.refused; }
  get isPermanentlyDenied() { return this.now.status === "denied"; }
  get unsupportedReason() { return this.now.unsupportedReason; }
  get error() { return this.entered.value ? this.tracker.error.value : null; }

  readonly request = () => this.tracker.request();

  readonly enter = (): (() => void) => {
    this.entered.value = true;
    return this.tracker.join();
  };
}

/**
 * Follows a permission without asking. Ask with request() from a click.
 *
 *   const camera = rememberPermissionState("camera");
 *   if (!camera.isGranted) Button({ onClick: camera.request }, () => Text("Allow camera"));
 */
export const rememberPermissionState = (name: PermissionName): PermissionState => {
  const state = remember(name, () => new TrackedPermission(name));
  DisposableEffect(state, state.enter);
  return state;
};

class TrackedPermissions implements MultiplePermissionsState {
  constructor(readonly permissions: readonly PermissionState[]) {}

  get revoked() { return this.permissions.filter((p) => !p.isGranted); }
  get allGranted() { return this.permissions.every((p) => p.isGranted); }
  get isReady() { return this.permissions.every((p) => p.isReady); }
  get shouldShowRationale() { return this.permissions.some((p) => p.shouldShowRationale); }

  readonly request = () => requestPermissions(this.revoked.map((p) => p.name));
}

/** Several permissions as one, e.g. camera and microphone for a video call. */
export const rememberMultiplePermissionsState = (names: readonly PermissionName[]): MultiplePermissionsState => {
  const unique = [...new Set(names)];
  const permissions = unique.map((name) => key(name, () => rememberPermissionState(name)));
  return remember(unique.join(), () => new TrackedPermissions(permissions));
};
