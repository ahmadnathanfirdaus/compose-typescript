import { afterEach, describe, expect, it } from "vitest";
import { rememberDevicePicker, type DevicePickerKind, type DevicePickerState, type HidDevice, type NfcTag } from "../src/device/index.ts";
import { createFakeDevicePicker } from "../src/device/testing.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { cleanUp, leave, show } from "./device-screen.ts";

afterEach(cleanUp);

const open = async <K extends DevicePickerKind>(kind: K): Promise<DevicePickerState<K>> => {
  let picker!: DevicePickerState<K>;
  await show(() => { picker = rememberDevicePicker(kind); });
  return picker;
};
const KINDS: DevicePickerKind[] = ["bluetooth", "usb", "serial", "hid", "midi", "nfc"];

describe("rememberDevicePicker", () => {
  it.each(KINDS)("%s: says when the browser does not have it", async (kind) => {
    createFakePermissions();
    const picker = await open(kind);
    expect([picker.isSupported, picker.unsupportedReason?.kind]).toEqual([false, "unsupported"]);
  });

  it("gives the picked device, and null without an error when the list is closed", async () => {
    const device = { productName: "Card reader" } as HidDevice;
    createFakeDevicePicker("hid", device);
    const hid = await open("hid");
    expect([hid.isSupported, await hid.pick({ filters: [] }), hid.device]).toEqual([true, device, device]);
    leave();
    for (const kind of ["bluetooth", "serial"] as const) {
      createFakeDevicePicker(kind, null);
      const picker = await open(kind);
      const picked = await (picker as DevicePickerState<"bluetooth">).pick({ acceptAllDevices: true });
      expect([picked, picker.error, picker.isPicking]).toEqual([null, null, false]);
      leave();
    }
  });

  it("waits for an NFC tag, and stops waiting when the composable leaves", async () => {
    const tag: NfcTag = { serialNumber: "04:a2", records: [] };
    createFakeDevicePicker("nfc", tag);
    let nfc = await open("nfc");
    expect(await nfc.pick()).toEqual(tag);
    cleanUp();
    createFakeDevicePicker("nfc", null);
    nfc = await open("nfc");
    const picking = nfc.pick();
    expect(nfc.isPicking).toBe(true);
    leave();
    expect([await picking, nfc.error, nfc.isPicking]).toEqual([null, null, false]);
  });
});
