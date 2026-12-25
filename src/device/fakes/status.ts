import type { FakePermissions } from "../../permissions/testing.ts";
import { replaceInBrowser } from "../../permissions/replace-browser.ts";

export interface FakeNetworkValues {
  isOnline?: boolean;
  type?: string;
  effectiveType?: "slow-2g" | "2g" | "3g" | "4g";
  downlinkMbps?: number;
  saveData?: boolean;
}
export interface FakeNetwork {
  /** What is left out stays as it was. */
  set(values: FakeNetworkValues): void;
}
/** Pass details = false for Safari and Firefox, which only know online and offline. */
export const createFakeNetwork = (initial: FakeNetworkValues = {}, { details = true }: { details?: boolean } = {}): FakeNetwork => {
  const connection = new EventTarget();
  const apply = ({ isOnline, downlinkMbps, ...rest }: FakeNetworkValues) => {
    if (isOnline !== undefined) replaceInBrowser(navigator, "onLine", isOnline);
    Object.assign(connection, rest, downlinkMbps !== undefined && { downlink: downlinkMbps });
  };
  replaceInBrowser(navigator, "connection", details ? connection : undefined);
  apply({ isOnline: true, ...initial });
  return {
    set: (values) => {
      apply(values);
      if (values.isOnline !== undefined) window.dispatchEvent(new Event(values.isOnline ? "online" : "offline"));
      connection.dispatchEvent(new Event("change"));
    },
  };
};

export interface FakeBattery {
  set(values: { level?: number; isCharging?: boolean }): void;
}
export const createFakeBattery = ({ level = 1, isCharging = true }: { level?: number; isCharging?: boolean } = {}): FakeBattery => {
  const battery = Object.assign(new EventTarget(), { level, charging: isCharging });
  replaceInBrowser(window, "isSecureContext", true);
  replaceInBrowser(navigator, "getBattery", async () => battery);
  return {
    set: (values) => {
      if (values.level !== undefined) battery.level = values.level;
      if (values.isCharging !== undefined) battery.charging = values.isCharging;
      battery.dispatchEvent(new Event("levelchange"));
    },
  };
};

export interface FakeStorage {
  readonly isPersisted: boolean;
  usageBytes: number;
  quotaBytes: number;
}
export const createFakeStorage = (
  { permissions, usageBytes = 0, quotaBytes = 1_000_000 }: { permissions?: FakePermissions; usageBytes?: number; quotaBytes?: number } = {},
): FakeStorage => {
  let isPersisted = false;
  const storage = { get isPersisted() { return isPersisted; }, usageBytes, quotaBytes };
  replaceInBrowser(window, "isSecureContext", true);
  replaceInBrowser(navigator, "storage", {
    persisted: async () => isPersisted,
    persist: async () => (isPersisted ||= !permissions || (await permissions.ask("persistent-storage"))),
    estimate: async () => ({ usage: storage.usageBytes, quota: storage.quotaBytes }),
  });
  return storage;
};
