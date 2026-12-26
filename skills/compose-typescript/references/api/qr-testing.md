# compose-typescript/qr/testing

## Functions, classes, and constants

```text
createFakeQrCamera(options?): FakeQrCamera
createFakeQrCamera options: formats?: readonly CodeFormat[]; permissions?: FakePermissions; cameras?: FakeCamera[]; microphones?: string[]; screen?: boolean; resolution?: { width: number; height: number }
```

## Types

```text
type FakeCode = string | (Pick<DetectedCode, "text"> & Partial<DetectedCode>)
type FakeQrCamera: show(...codes: FakeCode[]): Promise<void>; putInto(image: Blob, ...codes: FakeCode[]): void; damage(image: Blob): void
```

Types of options that are written out above: FakeQrCameraOptions

Also here, and described in `compose-typescript/permissions/testing`: createFakePermissions, restoreBrowser
