import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { APPLY_UPDATE } from "./messages.ts";
import { activateWaiting, workerState } from "./service-worker.ts";

class AppUpdateState {
  private readonly applying = mutableStateOf(false);

  /** A new version is on this device and starts when the person agrees, or once every tab of the app was closed. */
  get isReady(): boolean {
    return workerState.isUpdateReady.value;
  }
  get isApplying(): boolean {
    return this.applying.value;
  }
  /** Starts the new version. Loads the page anew, so ask first: a half-written text would be lost. */
  readonly apply = async (): Promise<void> => {
    if (this.applying.value) return;
    this.applying.value = true;
    try {
      const registration = await navigator.serviceWorker?.getRegistration();
      if (registration) await activateWaiting(registration, { type: APPLY_UPDATE });
    } finally {
      this.applying.value = false;
      location.reload();
    }
  };
}
export type AppUpdate = Pick<AppUpdateState, "isReady" | "isApplying" | "apply">;

/**
 * Tells when a new version of the app was downloaded. Needs the `pwa` option of the plugin.
 *
 *   const update = rememberAppUpdate();
 *   if (update.isReady) Button({ onClick: update.apply, loading: update.isApplying }, () => Text("Update now"));
 */
export const rememberAppUpdate = (): AppUpdate => remember(() => new AppUpdateState());
