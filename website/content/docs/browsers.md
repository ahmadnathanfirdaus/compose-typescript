---
title: Browsers and limits
description: What was tested, what still has to be checked by a person, and what browsers do not allow.
---
compose-typescript is a prototype. This page says what is known, so that you do not have to find out by yourself.

## What was tested

The tests of the framework run in a simulated browser. It has no layout, no touch, and no camera. On top of that, these things ran in the engines of Chrome and Safari, on a Mac, with a camera and a microphone that were not real:

- Every page of the test app opens without errors at 375 px.
- Recording sound and video in Chromium; both files play in WebKit.
- Pulling to refresh, swiping rows away, and holding a tile to move it, with touch events in Chromium.
- Lists of 10,000 rows in WebKit set up as an iPhone: jumping to the middle and scrolling up, without jumps or gaps.
- The service worker, the offline page, the queue for requests, and a push message in Chromium.

> Firefox did not start on the computer that was used. Nothing has been checked there by hand.

## What still needs a person

No one has gone through these on real devices yet. The full list is in `docs/device-checks.md` in the repository.

- Animations at full speed, and springs in Safari and Firefox.
- Gestures on a phone: dragging, pinching, long presses, and sheets.
- Dialogs and fields above the keyboard of a phone.
- Large photos on an iPhone, and HEIC files.
- Camera, light, zoom, and permissions on real phones.
- Full screen and the lock screen while a video or a song plays.
- Screen readers: the components have names, roles, and keys, but nobody has listened to them with VoiceOver or TalkBack.

## What browsers do not allow

These limits belong to the browsers. They were collected while building, and not all of them were verified.

| Feature | Limit |
|---|---|
| Notifications | iPhone: only after adding the site to the home screen. Chrome on Android: only through a service worker |
| Reading the clipboard | Safari and Firefox show a "Paste" button each time |
| Full screen | iPhone: only for video |
| Vibration | not on iPhone |
| Recording the screen | not on phones |
| Battery and details of the connection | Chrome and Edge only |
| Bluetooth, USB, serial, HID, NFC | mostly Chrome and Edge; NFC only on Android |

The functions say so through `isSupported`, and `unsupportedReason` has the cause.

## Older browsers

The framework uses CSS that is a few years old at most: layers, `light-dark()`, `color-mix()`, and `:has()`. A browser without layers shows the page without any style, because every rule is inside one. Newer features, such as animations that follow scrolling, are only used where they exist.

## Limits of the framework

- In `LazyVerticalStaggeredGrid`, cards can change columns while you scroll up into a part that was never shown. Their heights are only known then.
- `Ctrl+F` does not find rows of a lazy list that are away from the screen.
- A `streaming` page needs JavaScript to show its content, and its status is always 200.
- The order of modifiers has no meaning. See [Coming from Compose](/docs/compose#modifiers-have-no-order).
- The page data is in the HTML twice: once as elements, and once as JSON for the takeover by the browser. For long texts this shows in the size of the file.
- Names can still change. There is no list of changes and no promise about versions yet.
