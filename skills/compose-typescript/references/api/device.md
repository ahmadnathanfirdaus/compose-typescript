# compose-typescript/device

## Composables

```text
CameraPreview(p)
CameraPreview p: camera: CameraState; contentDescription: string; mirrored?: boolean; contentScale?: "cover" | "contain"; modifier?
KeepScreenOn(options?: { enabled?: boolean })
```

## Composables that return a value

```text
rememberBattery(): BatteryState
rememberCamera(options?: { facing?: "back" | "front"; deviceId?: string; resolution?: Resolution; audio?: boolean }): CameraState
rememberClipboard(): ClipboardState
rememberDeviceMotion(enabled?: boolean): DeviceMotionState
rememberDeviceOrientation(enabled?: boolean): DeviceOrientationState
rememberDevicePicker(kind: K): DevicePickerState<K>
rememberFullscreen(ref?: { current: E | null }): FullscreenState
rememberHaptics(): HapticsState
rememberKeepScreenOn(enabled?: boolean): KeepScreenOnState
rememberLocation(options?: { accuracy?: "high" | "balanced"; timeoutMillis?: number; maxAgeMillis?: number }): LocationState
rememberMicrophone(options?: { deviceId?: string; voiceProcessing?: boolean; measureLevel?: boolean }): MicrophoneState
rememberNetworkStatus(): NetworkStatusState
rememberNotifications(): NotificationsState
rememberPageVisibility(): PageVisibilityState
rememberPersistentStorage(): PersistentStorageState
rememberScreenCapture(): ScreenCaptureState
rememberShare(): ShareState
```

## Functions, classes, and constants

```text
BatteryState = class ()
BatteryState: level, isCharging, isSupported, unsupportedReason, error
BatteryState.enter(): () => void
CameraState = class (options: { facing?: "back" | "front"; deviceId?: string; resolution?: Resolution; audio?: boolean })
CameraState: devices, canSwitch, facing, deviceId, resolution, hasTorch, isTorchOn, zoomRange, zoom, stream, isActive, isStarting, isSupported, unsupportedReason, error
CameraState.start(): Promise<boolean>
CameraState.switchFacing(): Promise<boolean>
CameraState.selectDevice(id: string): Promise<boolean>
CameraState.setResolution(resolution: { width: number; height: number }): Promise<boolean>
CameraState.setTorch(on: boolean): Promise<boolean>
CameraState.setZoom(zoom: number): Promise<boolean>
CameraState.takePhoto(options?): Promise<File | null>
CameraState.takePhoto options: type?: "image/jpeg" | "image/webp" | "image/png"; quality?: number; mirrored?: boolean; name?: string
CameraState.show(video: HTMLVideoElement, stream: MediaStream): () => void
CameraState.stop()
CameraState.enter(): () => void
ClipboardState = class ()
ClipboardState: isSupported, unsupportedReason, error
ClipboardState.writeText(text: string): Promise<boolean>
ClipboardState.readText(): Promise<string | null>
ClipboardState.writeImage(image: Blob | Promise<Blob>): Promise<boolean>
ClipboardState.readImage(): Promise<Blob | null>
ClipboardState.enter(): () => void
DeviceMotionState = class (permission: PermissionState)
DeviceMotionState: permission, reading, isSupported, unsupportedReason, error
DeviceMotionState.listen(): void | (() => void)
DeviceMotionState.enter(): () => void
DeviceOrientationState = class (permission: PermissionState)
DeviceOrientationState: permission, reading, isSupported, unsupportedReason, error
DeviceOrientationState.listen(): void | (() => void)
DeviceOrientationState.enter(): () => void
DevicePickerState = class (kind: K)
DevicePickerState: kind, device, isPicking, isSupported, unsupportedReason, error
DevicePickerState.pick(options: undefined extends Options<K> ? [options?: Options<K>] : [options: Options<K>]): Promise<Result<K> | null>
DevicePickerState.cancel()
DevicePickerState.enter(): () => void
FullscreenState = class (ref?: { current: E | null })
FullscreenState: isFullscreen, isSupported, unsupportedReason, error
FullscreenState.open(): Promise<boolean>
FullscreenState.exit(): Promise<void>
FullscreenState.toggle(): Promise<void>
FullscreenState.enter(): () => void
HapticsState = class ()
HapticsState: isSupported, unsupportedReason, error
HapticsState.perform(feedback: HapticFeedback | number[]): boolean
HapticsState.cancel()
HapticsState.enter(): () => void
KeepScreenOnState = class ()
KeepScreenOnState: isActive, isSupported, unsupportedReason, error
KeepScreenOnState.hold(): void | (() => void)
KeepScreenOnState.enter(): () => void
LocationState = class (options: { accuracy?: "high" | "balanced"; timeoutMillis?: number; maxAgeMillis?: number })
LocationState: location, isLocating, isFollowing, isSupported, unsupportedReason, error
LocationState.locate(): Promise<Location | null>
LocationState.follow()
LocationState.unfollow()
LocationState.enter(): () => void
MicrophoneState = class (options: { deviceId?: string; voiceProcessing?: boolean; measureLevel?: boolean })
MicrophoneState: devices, deviceId, isMuted, level, stream, isActive, isStarting, isSupported, unsupportedReason, error
MicrophoneState.start(): Promise<boolean>
MicrophoneState.selectDevice(id: string): Promise<boolean>
MicrophoneState.setMuted(muted: boolean)
MicrophoneState.stop()
MicrophoneState.enter(): () => void
NOTIFICATION_CLICK: "compose-typescript:notification-click"
NetworkStatusState = class ()
NetworkStatusState: isOnline, type, effectiveType, downlinkMbps, saveData, isSupported, unsupportedReason, error
NetworkStatusState.enter(): () => void
NotificationsState = class (permission: PermissionState)
NotificationsState: permission, isSupported, unsupportedReason, error
NotificationsState.show(options): Promise<boolean>
NotificationsState.show options: title: string; body?: string; icon?: string; badge?: string; tag?: string; silent?: boolean; requireInteraction?: boolean; url?: string; onClick?: () => void
NotificationsState.close(tag: string): Promise<void>
PageVisibilityState = class ()
PageVisibilityState: isVisible, isSupported, unsupportedReason, error
PageVisibilityState.enter(): () => void
PersistentStorageState = class ()
PersistentStorageState: isPersisted, usageBytes, quotaBytes, isSupported, unsupportedReason, error
PersistentStorageState.persist(): Promise<boolean>
PersistentStorageState.refresh(): Promise<void>
PersistentStorageState.enter(): () => void
ScreenCaptureState = class ()
ScreenCaptureState: stream, isActive, isStarting, isSupported, unsupportedReason, error
ScreenCaptureState.start(options?: { audio?: boolean }): Promise<boolean>
ScreenCaptureState.stop()
ScreenCaptureState.enter(): () => void
ShareState = class ()
ShareState: isSupported, unsupportedReason, error
ShareState.canShare(content: { title?: string; text?: string; url?: string; files?: File[] }): boolean
ShareState.share(content: { title?: string; text?: string; url?: string; files?: File[] }): Promise<ShareResult>
ShareState.enter(): () => void
copyText(text: string): Promise<void>
```

## Types

```text
type Axes: x: number; y: number; z: number
type BluetoothDevice: readonly id: string; readonly name?: string; readonly gatt?: { readonly connected: boolean; connect(): Promise<unknown>; disconnect(): void }
type BluetoothOptions: filters?: { services?: (string | number)[]; name?: string; namePrefix?: string }[]; acceptAllDevices?: boolean; optionalServices?: (string | number)[]
type CameraFacing = "front" | "back"
type CameraOptions: facing?: "back" | "front"; deviceId?: string; resolution?: Resolution; audio?: boolean
type DeviceMotion: acceleration: Axes | null; accelerationWithGravity: Axes | null; rotationRate: Axes | null
type DeviceOrientation: alpha: number; beta: number; gamma: number; headingDegrees: number | null
type DevicePickerKind = keyof DevicePickerKinds
type DevicePickerKinds: bluetooth: { options: BluetoothOptions; result: BluetoothDevice }; usb: { options: UsbOptions; result: UsbDevice }; serial: { options: SerialOptions | undefined; result: SerialDevice }; hid: { options: HidOptions; result: HidDevice }
type DevicePickerKinds: midi: { options: { sysex?: boolean } | undefined; result: MIDIAccess }; nfc: { options: undefined; result: NfcTag }
type HapticFeedback = "light" | "medium" | "heavy" | "success" | "warning" | "error"
type HidDevice: readonly vendorId: number; readonly productId: number; readonly productName: string; readonly opened: boolean; open(): Promise<void>; close(): Promise<void>; sendReport(reportId: number, data: BufferSource): Promise<void>
type HidOptions: filters: { vendorId?: number; productId?: number; usagePage?: number; usage?: number }[]
type KeepScreenOnProps: enabled?: boolean
type Location: latitude: number; longitude: number; accuracyMeters: number; altitudeMeters: number | null; headingDegrees: number | null; speedMetersPerSecond: number | null; timeMillis: number
type LocationOptions: accuracy?: "high" | "balanced"; timeoutMillis?: number; maxAgeMillis?: number
type MediaDevice: id: string; label: string
type MicrophoneOptions: deviceId?: string; voiceProcessing?: boolean; measureLevel?: boolean
type NetworkDetails: isOnline: boolean; type: string | null; effectiveType: "slow-2g" | "2g" | "3g" | "4g" | null; downlinkMbps: number | null; saveData: boolean
type NfcRecord: recordType: string; mediaType?: string; data?: DataView
type NfcTag: serialNumber: string; records: readonly NfcRecord[]
type Resolution: width: number; height: number
type ScreenCaptureOptions: audio?: boolean
type SerialDevice: readonly readable: ReadableStream<Uint8Array> | null; readonly writable: WritableStream<Uint8Array> | null; open(options: { baudRate: number }): Promise<void>; close(): Promise<void>
type SerialOptions: filters?: { usbVendorId?: number; usbProductId?: number }[]
type ShareContent: title?: string; text?: string; url?: string; files?: File[]
type ShareResult = "shared" | "copied" | "cancelled" | "failed"
type UsbDevice: readonly vendorId: number; readonly productId: number; readonly productName?: string; readonly manufacturerName?: string; readonly serialNumber?: string; readonly opened: boolean; open(): Promise<void>; close(): Promise<void>
type UsbOptions: filters: { vendorId?: number; productId?: number; classCode?: number }[]
type ZoomRange: min: number; max: number; step: number
```

Types of options that are written out above: CameraPreviewProps, NotificationContent, PhotoOptions

Also here, and described in `compose-typescript/permissions`: DeviceError, DeviceErrorKind
