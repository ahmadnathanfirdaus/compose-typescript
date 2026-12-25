import { afterEach, describe, expect, it } from "vitest";
import {
  rememberBattery, rememberHaptics, rememberNetworkStatus, rememberPersistentStorage, type BatteryState, type HapticsState,
  type NetworkStatusState, type PersistentStorageState,
} from "../src/device/index.ts";
import { createFakeBattery, createFakeNetwork, createFakeStorage, createFakeVibration } from "../src/device/testing.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { replaceInBrowser } from "../src/permissions/testing.ts";
import { cleanUp, leave, show } from "./device-screen.ts";

afterEach(cleanUp);

describe("rememberNetworkStatus", () => {
  let network!: NetworkStatusState;
  const open = () => show(() => { network = rememberNetworkStatus(); });

  it("follows the connection until the composable leaves", async () => {
    const fake = createFakeNetwork({ effectiveType: "4g", saveData: true });
    await open();
    expect([network.isOnline, network.effectiveType, network.saveData, network.type]).toEqual([true, "4g", true, null]);
    fake.set({ isOnline: false, effectiveType: "2g" });
    expect([network.isOnline, network.effectiveType]).toEqual([false, "2g"]);
    leave();
    fake.set({ isOnline: true });
    expect(network.isOnline).toBe(false);
  });

  it("knows online and offline in every browser", async () => {
    const fake = createFakeNetwork({}, { details: false });
    await open();
    expect([network.isSupported, network.effectiveType]).toEqual([true, null]);
    fake.set({ isOnline: false });
    expect(network.isOnline).toBe(false);
  });
});

describe("rememberBattery", () => {
  let battery!: BatteryState;
  const open = () => show(() => { battery = rememberBattery(); });

  it("follows level and charging, or says it is not supported", async () => {
    const fake = createFakeBattery({ level: 0.5, isCharging: false });
    await open();
    expect([battery.level, battery.isCharging]).toEqual([0.5, false]);
    fake.set({ level: 0.4, isCharging: true });
    expect([battery.level, battery.isCharging]).toEqual([0.4, true]);
    cleanUp();
    replaceInBrowser(navigator, "getBattery", undefined);
    await open();
    expect([battery.isSupported, battery.level]).toEqual([false, null]);
  });
});

describe("rememberPersistentStorage", () => {
  let storage!: PersistentStorageState;
  const open = () => show(() => { storage = rememberPersistentStorage(); });

  it("shows usage, and asks only when told to", async () => {
    const permissions = createFakePermissions();
    const fake = createFakeStorage({ permissions, usageBytes: 10, quotaBytes: 100 });
    await open();
    expect([storage.usageBytes, storage.quotaBytes, storage.isPersisted, permissions.asked]).toEqual([10, 100, false, []]);
    fake.usageBytes = 20;
    expect([await storage.persist(), storage.isPersisted, storage.usageBytes]).toEqual([true, true, 20]);
  });

  it("a no is an answer, not an error", async () => {
    createFakeStorage({ permissions: createFakePermissions({ "persistent-storage": "denied" }) });
    await open();
    expect([await storage.persist(), storage.error]).toEqual([false, null]);
  });
});

describe("rememberHaptics", () => {
  let haptics!: HapticsState;
  const open = () => show(() => { haptics = rememberHaptics(); });

  it("vibrates by name or pattern, and does nothing on an iPhone", async () => {
    const fake = createFakeVibration();
    await open();
    haptics.perform("light");
    haptics.perform([5, 5, 5]);
    expect(fake.patterns).toEqual([[10], [5, 5, 5]]);
    cleanUp();
    replaceInBrowser(navigator, "vibrate", undefined);
    await open();
    expect([haptics.isSupported, haptics.perform("heavy")]).toEqual([false, false]);
  });
});
