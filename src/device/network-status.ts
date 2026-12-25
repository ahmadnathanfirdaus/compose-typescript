import { mutableStateOf } from "../runtime/state.ts";
import { structuralEqualityPolicy } from "../runtime/state-policy.ts";
import { DeviceState, rememberDeviceState } from "./device-state.ts";
import { sharedSource } from "./shared-source.ts";

/** Chrome and Edge only. */
interface NetworkInformation extends EventTarget {
  readonly type?: string;
  readonly effectiveType?: "slow-2g" | "2g" | "3g" | "4g";
  readonly downlink?: number;
  readonly saveData?: boolean;
}
const connection = () => (navigator as Navigator & { connection?: NetworkInformation }).connection;

export interface NetworkDetails {
  isOnline: boolean;
  /** "wifi", "cellular", and so on. null when the browser does not tell. */
  type: string | null;
  /** How fast it feels, not the actual technology. null when the browser does not tell. */
  effectiveType: "slow-2g" | "2g" | "3g" | "4g" | null;
  downlinkMbps: number | null;
  /** The person asked to use less data. */
  saveData: boolean;
}
const NEUTRAL: NetworkDetails = { isOnline: true, type: null, effectiveType: null, downlinkMbps: null, saveData: false };

const read = (): NetworkDetails => {
  const c = connection();
  return {
    isOnline: navigator.onLine !== false, type: c?.type ?? null, effectiveType: c?.effectiveType ?? null,
    downlinkMbps: c?.downlink ?? null, saveData: c?.saveData ?? false,
  };
};
const followNetwork = sharedSource<NetworkDetails>((emit) => {
  const update = () => emit(read());
  const network = connection();
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  network?.addEventListener?.("change", update);
  update();
  return () => {
    window.removeEventListener("online", update);
    window.removeEventListener("offline", update);
    network?.removeEventListener?.("change", update);
  };
});

class NetworkStatusState extends DeviceState implements NetworkDetails {
  protected readonly subject = "network status";
  protected override readonly needsHttps = false;
  private readonly details = mutableStateOf(NEUTRAL, structuralEqualityPolicy());

  /**
   * true until mounted. false is certain; true only means there is a network, not that the internet answers.
   */
  get isOnline() { return this.details.value.isOnline; }
  get type() { return this.details.value.type; }
  get effectiveType() { return this.details.value.effectiveType; }
  get downlinkMbps() { return this.details.value.downlinkMbps; }
  get saveData() { return this.details.value.saveData; }

  protected hasApi() { return "onLine" in navigator; }
  protected override onEnter() { return followNetwork((details) => (this.details.value = details)); }
}
export type { NetworkStatusState };

export const rememberNetworkStatus = (): NetworkStatusState => rememberDeviceState(() => new NetworkStatusState());
