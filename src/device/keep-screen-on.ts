import { mutableStateOf } from "../runtime/state.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { DeviceState, rememberDeviceState } from "./device-state.ts";
import { followVisibility } from "./page-visibility.ts";
import { sharedSource } from "./shared-source.ts";

type Report = { isActive: boolean } | { error: unknown };

/** One lock for the whole page. The browser takes it away whenever the tab is hidden, so it is taken again on return. */
const holdLock = sharedSource<Report>((emit) => {
  let lock: WakeLockSentinel | null = null;
  let [taking, stopped] = [false, false];
  const take = async () => {
    if (lock || taking) return;
    taking = true;
    try {
      const taken = await navigator.wakeLock.request("screen");
      if (stopped) return void taken.release();
      lock = taken;
      taken.addEventListener("release", () => {
        lock = null;
        if (!stopped) emit({ isActive: false });
      });
      emit({ isActive: true });
    } catch (error) {
      // Refused when the battery is low, or when the tab was hidden in the meantime.
      if (!stopped) emit({ error });
    } finally {
      taking = false;
    }
  };
  const leave = followVisibility((visible) => {
    if (visible) void take();
  });
  return () => {
    stopped = true;
    leave();
    void lock?.release();
  };
});

class KeepScreenOnState extends DeviceState {
  protected readonly subject = "keeping the screen on";
  private readonly active = mutableStateOf(false);

  /** Whether the screen really stays on now. */
  get isActive(): boolean { return this.active.value; }

  protected hasApi() { return Boolean(navigator.wakeLock); }

  /** @internal */
  readonly hold = (): (() => void) | void => {
    if (!this.isSupported) return;
    const release = holdLock((report) => {
      this.active.value = "isActive" in report && report.isActive;
      if ("error" in report) this.fail(report.error);
      else this.failure.value = null;
    });
    return () => {
      release();
      this.active.value = false;
    };
  };
}
export type { KeepScreenOnState };

/** Keeps the screen on while `enabled`, and tells whether that works. Use KeepScreenOn() when that does not matter. */
export const rememberKeepScreenOn = (enabled = true): KeepScreenOnState => {
  const state = rememberDeviceState(() => new KeepScreenOnState());
  DisposableEffect(state, enabled, () => (enabled ? state.hold() : undefined));
  return state;
};

export interface KeepScreenOnProps {
  /** Default: true */
  enabled?: boolean;
}
/** The screen does not turn off while this is composed: for a recipe, a video, or a ticket with a code. */
export const KeepScreenOn = ({ enabled = true }: KeepScreenOnProps = {}): void => {
  rememberKeepScreenOn(enabled);
};
