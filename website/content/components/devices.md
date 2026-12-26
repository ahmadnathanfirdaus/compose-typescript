---
title: Camera and screen
description: The two components among many functions for devices. One shows the camera, and one keeps the screen on.
components: CameraPreview, KeepScreenOn
moved: PermissionGate
---
Most of `compose-typescript/device` are functions that give state. The guide about [permissions and devices](/docs/devices) lists them.

## Status, clipboard, sharing

::example devices/status

## The camera

`rememberCamera()` starts and stops it, takes photos, and changes light and zoom. `CameraPreview` shows what it sees.

```ts
const Mirror = () => {
  const camera = rememberCamera({ facing: "front" });
  if (camera.isActive) CameraPreview({ camera, contentDescription: "Your camera" });
  Button({ onClick: () => (camera.isActive ? camera.stop() : void camera.start()) }, () => Text(camera.isActive ? "Stop" : "Start"));
  if (camera.error) Text(camera.error.message);
};
```

Say why before you ask for it. The [PermissionGate](ui:/components/permission-gate) of Compose UI does that.

## A screen that stays on

`KeepScreenOn()` keeps the screen from going dark for as long as it is composed, for example next to a recipe.

## Options

::components

## In Compose UI

It was on this page in version 0.1. It has a look, so it belongs to [Compose UI](ui:/) now.

::moved
