# compose-typescript/device/testing

## Functions, classes, and constants

```text
createFakeBattery(options?: { level?: number; isCharging?: boolean }): FakeBattery
createFakeClipboard(options?: { permissions?: FakePermissions; legacy?: boolean }): FakeClipboard
createFakeDevicePicker(kind: K, result: DevicePickerKinds[K]["result"] | null)
createFakeFullscreen(options?: { supported?: boolean }): FakeFullscreen
createFakeLocation(options?: { permissions?: FakePermissions; place?: FakePlace }): FakeLocation
createFakeMediaDevices(options?): FakeMediaDevices
createFakeMediaDevices options: permissions?: FakePermissions; cameras?: FakeCamera[]; microphones?: string[]; screen?: boolean; resolution?: { width: number; height: number }
createFakeNetwork(initial?, options?: { details?: boolean }): FakeNetwork
createFakeNetwork initial: isOnline?: boolean; type?: string; effectiveType?: "slow-2g" | "2g" | "3g" | "4g"; downlinkMbps?: number; saveData?: boolean
createFakeNotifications(options?: { permissions?: FakePermissions; serviceWorker?: boolean; needsServiceWorker?: boolean }): FakeNotifications
createFakePageVisibility(visible?: boolean): FakePageVisibility
createFakeSensors(): FakeSensors
createFakeShare(options?: { supported?: boolean; files?: boolean }): FakeShare
createFakeStorage(options?: { permissions?: FakePermissions; usageBytes?: number; quotaBytes?: number }): FakeStorage
createFakeVibration(): FakeVibration
createFakeWakeLock(): FakeWakeLock
```

## Types

```text
type FakeBattery: set(values: { level?: number; isCharging?: boolean }): void
type FakeCamera: label: string; facing?: "front" | "back"; torch?: boolean; zoom?: { min: number; max: number; step: number }
type FakeClipboard: text: string; image: Blob | null
type FakeClipboardOptions: permissions?: FakePermissions; legacy?: boolean
type FakeFullscreen: readonly element: Element | null; leave(): void
type FakeLocation: readonly watchCount: number; moveTo(place: FakePlace): void; fail(kind: "not-found" | "timeout"): void
type FakeMediaDevices: readonly running: string[]; readonly requests: MediaStreamConstraints[]; setBusy(busy: boolean): void; setLoudness(amplitude: number): void; unplug(label: string): void; plugIn(camera: FakeCamera): void
type FakeNetwork: set(values: FakeNetworkValues): void
type FakeNotifications: readonly shown: ShownNotification[]; click(title: string): void
type FakeNotificationsOptions: permissions?: FakePermissions; serviceWorker?: boolean; needsServiceWorker?: boolean
type FakePageVisibility: setVisible(visible: boolean): void
type FakePlace: latitude: number; longitude: number; accuracyMeters?: number
type FakeSensors: move(motion: Partial<DeviceMotion>): void; turn(orientation: Partial<DeviceOrientation>): void
type FakeShare: readonly shared: ShareContent[]; cancelNext(): void
type FakeStorage: isPersisted: boolean; usageBytes: number; quotaBytes: number
type FakeVibration: patterns: number[][]
type FakeWakeLock: readonly isHeld: boolean; readonly requestCount: number; release(): void; refuse(): void
type ShownNotification: title: string; via: "page" | "worker"; body?: string; tag?: string
```

Types of options that are written out above: FakeMediaOptions, FakeNetworkValues

Also here, and described in `compose-typescript/permissions/testing`: replaceInBrowser, restoreBrowser
