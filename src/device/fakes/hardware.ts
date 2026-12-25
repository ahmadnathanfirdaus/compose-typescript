import { replaceInBrowser } from "../../permissions/replace-browser.ts";
import type { DevicePickerKind, DevicePickerKinds } from "../device-picker-types.ts";

export interface FakeVibration {
  /** Every pattern so far. */
  readonly patterns: number[][];
}
export const createFakeVibration = (): FakeVibration => {
  const patterns: number[][] = [];
  replaceInBrowser(navigator, "vibrate", (pattern: number | number[]) => {
    if (pattern) patterns.push([pattern].flat());
    return true;
  });
  return { patterns };
};

/** The person picks `result`, or closes the list with null. For NFC this is the tag; null means no tag ever comes. */
export const createFakeDevicePicker = <K extends DevicePickerKind>(kind: K, result: DevicePickerKinds[K]["result"] | null): void => {
  replaceInBrowser(window, "isSecureContext", true);
  const choose = async () => {
    if (!result) throw new DOMException("Nothing chosen", "NotFoundError");
    return result;
  };
  const install: Record<DevicePickerKind, () => void> = {
    bluetooth: () => replaceInBrowser(navigator, "bluetooth", { requestDevice: choose }),
    usb: () => replaceInBrowser(navigator, "usb", { requestDevice: choose }),
    serial: () => replaceInBrowser(navigator, "serial", { requestPort: choose }),
    hid: () => replaceInBrowser(navigator, "hid", { requestDevice: async () => (result ? [result] : []) }),
    midi: () => replaceInBrowser(navigator, "requestMIDIAccess", choose),
    nfc: () => replaceInBrowser(window, "NDEFReader", class extends EventTarget {
      scan = async () => {
        const tag = result as DevicePickerKinds["nfc"]["result"] | null;
        if (tag) queueMicrotask(() => this.dispatchEvent(Object.assign(new Event("reading"), { serialNumber: tag.serialNumber, message: tag })));
      };
    }),
  };
  install[kind]();
};
