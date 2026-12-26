import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToString } from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import * as device from "../src/device/index.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { createFakeMediaDevices, createFakeNetwork, createFakePageVisibility } from "../src/device/testing.ts";
import { cleanUp, duringExport, show } from "./device-screen.ts";

afterEach(cleanUp);

const HOOKS: Record<string, () => { isSupported: boolean }> = {
  camera: () => device.rememberCamera(), microphone: () => device.rememberMicrophone(), screen: () => device.rememberScreenCapture(),
  location: () => device.rememberLocation(), motion: () => device.rememberDeviceMotion(), orientation: () => device.rememberDeviceOrientation(),
  notifications: () => device.rememberNotifications(), clipboard: () => device.rememberClipboard(), share: () => device.rememberShare(),
  haptics: () => device.rememberHaptics(), storage: () => device.rememberPersistentStorage(), keepScreenOn: () => device.rememberKeepScreenOn(),
  fullscreen: () => device.rememberFullscreen(), network: () => device.rememberNetworkStatus(), battery: () => device.rememberBattery(),
  visibility: () => device.rememberPageVisibility(), picker: () => device.rememberDevicePicker("midi"),
};

describe("HTML export", () => {
  it.each(Object.keys(HOOKS))("%s never touches the browser, and starts unsupported", (name) => {
    vi.stubGlobal("navigator", undefined);
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    try {
      expect(duringExport(HOOKS[name], (s) => s.isSupported)).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("the first composition in the browser is the same as the export", async () => {
    createFakePermissions({ camera: "granted" });
    createFakeMediaDevices();
    createFakeNetwork({ isOnline: false });
    createFakePageVisibility(false);
    const seen: string[] = [];
    const screen = () => {
      const [camera, network, page] = [device.rememberCamera(), device.rememberNetworkStatus(), device.rememberPageVisibility()];
      seen.push([camera.isSupported, camera.devices.length, network.isOnline, page.isVisible].join());
      Text(seen.at(-1)!);
    };
    const { html } = renderToString(screen);
    const box = await show(screen);
    expect(seen[1]).toBe(seen[0]);
    expect(html).toContain("false,0,true,true");
    expect(box.textContent).toBe("true,2,false,false");
  });
});
