---
title: QR scanner
description: The camera with a frame to aim, a light, and a picture instead of the camera.
components: QrScannerDialog, QrScanner
looks: qrScanner
---
These come from `compose-typescript/ui/qr`. `QrScannerDialog` covers the screen, and `QrScanner` is a part of a page.

::example qr-scanner/scan

`rememberQrScanner({ onScan })` holds the camera. It is off until somebody starts it, and off again when this leaves the page.

> A code is written by a stranger. The scanner never opens anything. Show where an address goes, ask, and only open https, as in the example.

- The camera needs https. People without a camera can choose a picture.
- What lies on the picture has the dark colors of the theme.
- The words are English until you change them with `labels`.

The guide about [QR codes](framework:/docs/qr) has warnings about addresses, other kinds of codes, and drawing a code of your own.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes through the buttons |
| Escape | Closes the dialog |

## Do and do not

do: Offer to type the code as well.
not: Start the camera without being asked.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
