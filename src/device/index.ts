/** Features of the device. Every rememberX() has isSupported, and the same first composition as the exported HTML. */
export type { DeviceError, DeviceErrorKind } from "../permissions/device-error.ts";

export { rememberCamera, type CameraOptions, type CameraState, type Resolution } from "./camera.ts";
export type { CameraFacing, ZoomRange } from "./camera-features.ts";
export type { PhotoOptions } from "./camera-photo.ts";
export { CameraPreview, type CameraPreviewProps } from "./camera-preview.ts";
export { rememberMicrophone, type MicrophoneOptions, type MicrophoneState } from "./microphone.ts";
export type { MediaDevice } from "./media-devices.ts";
export { rememberScreenCapture, type ScreenCaptureOptions, type ScreenCaptureState } from "./screen-capture.ts";

export { rememberLocation, type Location, type LocationOptions, type LocationState } from "./location.ts";
export { rememberDeviceMotion, type Axes, type DeviceMotion, type DeviceMotionState } from "./device-motion.ts";
export { rememberDeviceOrientation, type DeviceOrientation, type DeviceOrientationState } from "./device-orientation.ts";

export { NOTIFICATION_CLICK, rememberNotifications, type NotificationContent, type NotificationsState } from "./notifications.ts";
export { copyText } from "./copy-text.ts";
export { rememberClipboard, type ClipboardState } from "./clipboard.ts";
export { rememberShare, type ShareContent, type ShareResult, type ShareState } from "./share.ts";
export { rememberHaptics, type HapticFeedback, type HapticsState } from "./haptics.ts";
export { rememberPersistentStorage, type PersistentStorageState } from "./persistent-storage.ts";
export { KeepScreenOn, rememberKeepScreenOn, type KeepScreenOnProps, type KeepScreenOnState } from "./keep-screen-on.ts";
export { rememberFullscreen, type FullscreenState } from "./fullscreen.ts";

export { rememberNetworkStatus, type NetworkDetails, type NetworkStatusState } from "./network-status.ts";
export { rememberBattery, type BatteryState } from "./battery.ts";
export { rememberPageVisibility, type PageVisibilityState } from "./page-visibility.ts";

export { rememberDevicePicker, type DevicePickerState } from "./device-picker.ts";
export type {
  BluetoothDevice, BluetoothOptions, DevicePickerKind, DevicePickerKinds, HidDevice, HidOptions, NfcRecord, NfcTag, SerialDevice,
  SerialOptions, UsbDevice, UsbOptions,
} from "./device-picker-types.ts";
