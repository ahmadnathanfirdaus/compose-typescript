import { mutableStateOf } from "../runtime/state.ts";
import { DeviceState, rememberDeviceState } from "./device-state.ts";
import { sharedSource } from "./shared-source.ts";

/** Chrome and Edge only; the others removed it because it helped to recognize people. */
interface BatteryManager extends EventTarget {
  readonly level: number;
  readonly charging: boolean;
}
type BatteryNavigator = Navigator & { getBattery?(): Promise<BatteryManager> };
interface Battery {
  level: number;
  isCharging: boolean;
}

const followBattery = sharedSource<Battery>((emit) => {
  let [battery, stopped] = [null as BatteryManager | null, false];
  const update = () => emit({ level: battery!.level, isCharging: battery!.charging });
  (navigator as BatteryNavigator).getBattery!().then((found) => {
    if (stopped) return;
    battery = found;
    for (const event of ["levelchange", "chargingchange"]) battery.addEventListener(event, update);
    update();
  }, () => {}); // blocked by the page's policy: the level stays unknown
  return () => {
    stopped = true;
    for (const event of ["levelchange", "chargingchange"]) battery?.removeEventListener(event, update);
  };
});

class BatteryState extends DeviceState {
  protected readonly subject = "battery status";
  private readonly battery = mutableStateOf<Battery | null>(null);

  /** 0..1, or null while unknown. */
  get level(): number | null { return this.battery.value?.level ?? null; }
  /** null while unknown. */
  get isCharging(): boolean | null { return this.battery.value?.isCharging ?? null; }

  protected hasApi() { return Boolean((navigator as BatteryNavigator).getBattery); }
  protected override onEnter() { return followBattery((battery) => (this.battery.value = battery)); }
}
export type { BatteryState };

export const rememberBattery = (): BatteryState => rememberDeviceState(() => new BatteryState());
