/**
 * Fakes for tests of apps. They replace the browser underneath, so the app itself does not have to change:
 *
 *   const media = createFakeMediaDevices({ permissions: createFakePermissions({ camera: "denied" }) });
 *   afterEach(restoreBrowser);
 */
export { replaceInBrowser, restoreBrowser } from "../permissions/testing.ts";
export { createFakeMediaDevices, type FakeCamera, type FakeMediaDevices, type FakeMediaOptions } from "./fakes/media.ts";
export { createFakeLocation, type FakeLocation, type FakePlace } from "./fakes/location.ts";
export {
  createFakeNotifications, type FakeNotifications, type FakeNotificationsOptions, type ShownNotification,
} from "./fakes/notifications.ts";
export {
  createFakeClipboard, createFakeShare, type FakeClipboard, type FakeClipboardOptions, type FakeShare,
} from "./fakes/clipboard-and-share.ts";
export {
  createFakeFullscreen, createFakePageVisibility, createFakeWakeLock, type FakeFullscreen, type FakePageVisibility, type FakeWakeLock,
} from "./fakes/screen.ts";
export {
  createFakeBattery, createFakeNetwork, createFakeStorage, type FakeBattery, type FakeNetwork, type FakeNetworkValues, type FakeStorage,
} from "./fakes/status.ts";
export { createFakeSensors, type FakeSensors } from "./fakes/sensors.ts";
export { createFakeDevicePicker, createFakeVibration, type FakeVibration } from "./fakes/hardware.ts";
