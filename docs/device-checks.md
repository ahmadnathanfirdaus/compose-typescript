# Checks on real devices

Automatic tests cover the logic, but a test DOM has no layout, touch, camera, or sensors. These checks need a person. The pages under `/lab` in `apps/playground` show them.

Tick a line once it was seen working, with the date and browser.

## Motion and touch

- [ ] Animations are smooth at full frame rate, and springs overshoot in Safari and Firefox (`/lab/motion`)
- [ ] With the system setting for reduced motion on, only short fades remain
- [ ] Performance panel: no script per frame during enter and exit transitions
- [ ] Dragging on a phone: the page still scrolls the other way, no text selection, no click afterwards (`/lab/gesture`)
- [ ] Long press on Android and iPhone: fires once, without the browser's own menu
- [ ] Pinch and rotate on a phone, and trackpad pinch in Chrome and Safari
- [ ] Throwing an `anchoredDraggable`, and grabbing it while it moves
- [ ] `nestedScroll` with wheel and touch
- [ ] `animateScrollTo` finishes in Safari
- [ ] A screen reader names toggles, radio groups, and the extra actions of `combinedClickable`

- [ ] Pull to refresh starts only at the top, without the browser reloading the page (`/lab/drag`)
- [ ] Swiping a row away still lets the page scroll up and down
- [ ] Holding a photo picks it up without the menu of the system, and swiping over it scrolls
- [ ] Reordering near the edge of a scrolling box scrolls it
- [ ] Going back halfway through a shared transition turns around without a jump (`/lab/shared`)
- [ ] Carousels in Safari and Firefox keep up with the finger

## Saved state

- [ ] A draft comes back after a reload and with the back button in Safari and Firefox (`/lab/state`)
- [ ] Private windows, and returning through the browser's back/forward cache

## Uploads

- [ ] Progress moves on a slow connection
- [ ] Going offline and back online during an upload
- [ ] Reloading halfway and picking the same file again continues
- [ ] Saving a downloaded file in Safari and on iPhone

## Images

- [ ] `/lab/image` with iPhone photos (JPEG and HEIC): the result is upright and keeps its colors
- [ ] A 48 megapixel photo on an iPhone and a mid-range Android does not close the tab
- [ ] Safari falls back to JPEG when it cannot write WebP
- [ ] With workers blocked by a content security policy, processing still works on the page

## Permissions and devices

iPhone, Safari:
- [ ] The camera preview plays inline; the front camera is mirrored, the saved photo is not
- [ ] Taking a photo with and without a preview, and in portrait
- [ ] Switching cameras, and coming back from another app with the camera on
- [ ] The permission status after granting, reloading, and refusing
- [ ] Motion sensors ask from a click
- [ ] Full screen works for a video

Android, Chrome:
- [ ] Torch and zoom, compass, vibration, NFC
- [ ] Notifications with and without a service worker
- [ ] Sharing files

Desktop, in Chrome, Safari, and Firefox:
- [ ] Changing a permission in the site settings while the page is open
- [ ] Camera blocked by the system but allowed for the site shows "denied"
- [ ] Unplugging a webcam, and a camera used by another app
- [ ] Stopping a screen recording with the browser's own button
- [ ] Copying text over http and inside an open dialog
- [ ] The microphone level moves, and the camera and microphone lights go out when leaving the page
- [ ] The screen stays on again after switching tabs

## Components

- [ ] Sheets can be dragged by the handle and by the content, and scroll at half height (`/lab/ui-forms`)
- [ ] Dialogs, sheets, and the chat field stay visible above the on-screen keyboard
- [ ] `SearchBar` in full screen opens the keyboard on the first tap on an iPhone
- [ ] The back button and the iOS back swipe close overlays with `closeOnBack`
- [ ] Price, card, and phone fields with an Android keyboard, and typing Japanese or Chinese
- [ ] `Autocomplete`, `RangeSlider`, and the counter with VoiceOver and TalkBack
- [ ] Top bars and the floating button respect the notch and the home indicator (`/lab/ui-page?demo=suite`)
- [ ] Pinch, swipe, and pull-down in `ImageViewer`; pinch in `ImageCropper` (`/lab/ui-files`)
- [ ] Menus and tooltips in Firefox and Safari, near edges and while scrolling

## Video and audio

- [ ] iPhone: full screen with captions, the lock screen, and a playlist that continues while locked (`/lab/video`, `/lab/audio`)
- [ ] Android: double tap skips without zooming, and full screen turns a wide video
- [ ] Recordings from Chrome, Safari, and Firefox play in the other two, with the right length
- [ ] A phone call during a recording leaves a usable file, and the camera light goes out on stop
- [ ] An HLS stream in Safari, and through hls.js elsewhere

## Checked without a device

These ran in the engines that Playwright brings, with a fake camera and microphone. A real phone can still differ.

- Every lab page opens without errors at 375px in WebKit and Chromium. Firefox did not start on the machine used for this.
- Recording sound and video in Chromium; both files play in WebKit
- Pulling to refresh, swiping rows away, scrolling from a row, and holding a tile to move it, with touch events in Chromium
- Lists of 10,000 rows in WebKit as an iPhone: jumping to the middle and scrolling up, without jumps or blanks
- The service worker, the offline page, the request queue, and a push message in Chromium

The WebKit of Playwright ends the page as soon as `pushManager.getSubscription()` is called, on any site. Push in Safari can only be checked on a real device.

## Only a person can judge

- [ ] VoiceOver and TalkBack: reordering, the date picker, the data table, and swipe rows
- [ ] Whether announcements come at a good moment and are not too many: loading, errors, and messages
- [ ] The high-contrast look of the system, and text at 200%

## Known browser limits

- In `LazyVerticalStaggeredGrid`, cards can change columns while scrolling up into a part that was never shown, because their heights are only known then.

Collected while building, not all verified:

| Feature | Limit |
|---|---|
| Notifications | iPhone: only after adding the site to the home screen. Android Chrome: only through a service worker |
| Reading the clipboard | Safari and Firefox show a "Paste" button each time |
| Full screen | iPhone: only video |
| Vibration | Not on iPhone |
| Screen recording | Not on phones |
| Battery and connection details | Chrome and Edge only |
| Bluetooth, USB, serial, HID, NFC | Mostly Chrome and Edge; NFC only on Android |
