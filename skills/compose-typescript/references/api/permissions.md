# compose-typescript/permissions

## Composables that return a value

```text
rememberMultiplePermissionsState(names: readonly PermissionName[]): MultiplePermissionsState
rememberPermissionState(name: "camera" | "clipboard-read" | "geolocation" | "microphone" | "motion" | "notifications" | "persistent-storage"): PermissionState
```

## Types

```text
type DeviceError: kind: "denied" | "in-use" | "insecure" | "not-found" | "timeout" | "unknown" | "unsupported"; message: string; cause?: unknown
type DeviceErrorKind = "denied" | "not-found" | "in-use" | "unsupported" | "insecure" | "timeout" | "unknown"
type MultiplePermissionsState: readonly permissions: readonly PermissionState[]; readonly allGranted: boolean; readonly isReady: boolean; readonly revoked: readonly PermissionState[]; readonly shouldShowRationale: boolean; request(): Promise<Partial<Record<PermissionName, PermissionStatus>>>
type PermissionName = | "camera" | "microphone" | "geolocation" | "notifications" | "clipboard-read" | "persistent-storage" | "motion"
type PermissionState: readonly name: PermissionName; readonly status: PermissionStatus; readonly isGranted: boolean; readonly isReady: boolean; readonly shouldShowRationale: boolean; readonly isPermanentlyDenied: boolean; readonly unsupportedReason: DeviceError | null
type PermissionState: readonly error: DeviceError | null; request(): Promise<PermissionStatus>
type PermissionStatus = "granted" | "denied" | "prompt" | "unsupported"
```
