---
title: Permissions and camera
description: The few components among many functions for devices.
components: PermissionGate, CameraPreview, KeepScreenOn
---
Most of `compose-typescript/device` has no look of its own. The guide about [permissions and devices](/docs/devices) lists what there is.

## Explain, then ask

A browser asks once. After a refusal, only its settings can change the answer. So `PermissionGate` shows your reason first and asks when the button is pressed.

::example devices/permission

## Status, clipboard, sharing

::example devices/status

`KeepScreenOn()` keeps the screen from going dark for as long as it is composed, for example next to a recipe.

## Options

::components
