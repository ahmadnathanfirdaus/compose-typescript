---
title: Permissions and devices
description: Camera, location, clipboard, sharing, and what else a device offers. Each one says whether it is there.
---
## The same shape everywhere

Every function in `compose-typescript/device` gives an object with state:

- `isSupported` is `false` in exported HTML and during the first composition, and then says whether this browser can do it.
- `unsupportedReason` says why not. Often it is the missing HTTPS.
- `error` is what went wrong last. A refusal, a camera that is used by another app, and a missing one are told apart by `error.kind`.

Everything stops when the composable leaves: the camera goes off, and the location is no longer followed.

```ts
const Nearby = () => {
  const place = rememberLocation();
  Button({ onClick: () => void place.locate(), loading: place.isLocating }, () => Text("Use my location"));
  if (place.location) Text(`${place.location.latitude}, ${place.location.longitude}`);
  if (place.error) Text(place.error.message);
};
```

The messages in `error` can be shown as they are, but they are in English. For another language, choose your own words by `kind`.

## What there is

| Function | Gives |
|---|---|
| `rememberCamera`, `CameraPreview` | a preview, photos, light, and zoom |
| `rememberMicrophone` | sound with its level |
| `rememberScreenCapture` | a picture of the screen or a window |
| `rememberLocation` | the place, once or continuously |
| `rememberDeviceMotion`, `rememberDeviceOrientation` | movement and direction |
| `rememberNotifications` | messages of the system while the app is open |
| `rememberClipboard`, `rememberShare` | copying, pasting, and the share menu |
| `rememberFullscreen`, `KeepScreenOn` | full screen, and a screen that stays on |
| `rememberHaptics` | vibration |
| `rememberNetworkStatus`, `rememberBattery`, `rememberPageVisibility` | the state of the device and the tab |
| `rememberPersistentStorage` | asks the browser not to clear the storage of the site |
| `rememberDevicePicker` | Bluetooth, USB, serial ports, HID, and NFC |

Not every browser has all of them. [Browsers and limits](/docs/browsers) has a list.

## Permissions

`rememberPermissionState()` from `compose-typescript/permissions` follows a permission without asking for it. A change in the settings of the browser shows at once where the browser reports it.

```ts
const Camera = () => {
  const camera = rememberPermissionState("camera");
  if (!camera.isReady) return;
  if (camera.isGranted) Text("Ready");
  else if (camera.isPermanentlyDenied) Text("Allow the camera in the settings of this site.");
  else Button({ onClick: () => void camera.request() }, () => Text("Allow the camera"));
};
```

Ask from a click, and say why before you ask. Browsers show the question once; after a refusal only their settings help. [PermissionGate](ui:/components/permission-gate) of Compose UI does these steps for you.

`rememberMultiplePermissionsState(["camera", "microphone"])` treats several as one, for example for a video call. `allGranted` tells whether nothing is missing, and `request()` asks for the rest.

Some browsers do not tell the status of every permission. It is then `"prompt"`, and only asking gives the answer.
