# compose-typescript roadmap

Everything that Jetpack Compose has and we do not, plus media, files, notifications, and device permissions. The work is split into phases, and each phase into lanes that run at the same time. `[x]` means done.

## Order and parallel work

```text
Phase 0  Foundation            coordinator alone
Phase 1  Core                  runtime | state | modifier | animation
Phase 2  Network and devices   network | images | permissions
Phase 3  Interface             page | forms | data | media
Phase 4  Heavy components      lists | dates | app | motion
Phase 5  Release               npm | docs | CI | audit
```

One agent per lane. At the end of a phase the coordinator merges, runs every test, tries it in a browser, then commits and pushes.

Folders in `src/` barely depend on each other apart from `runtime` and `style`, which is why this works. Only a few small files were shared by everyone; phase 0 split them.

## Lane rules

1. One lane, one owner per folder. Files of other lanes stay untouched; what is missing goes in the final report.
2. Each lane exports through the `index.ts` of its own folder. Only the coordinator changes the main exports and `package.json`.
3. A lane only runs its own tests. The coordinator runs the full suite, the builds, and the browser when merging.
4. At most four agents per phase. This saves tokens, and the computer has 8 GB of memory: a test has already failed only because too many processes ran at once.
5. Lanes do not commit. The coordinator commits and pushes after merging.
6. While a phase runs, `bun run dev` in an app that links the framework can break for a moment. Use `bun run preview` with the last build.

Code rules for every lane:

- Names and shapes follow Compose where that makes sense on the web.
- No new dependencies. What really needs one becomes an optional adapter.
- Features a browser may lack can be asked about first (`isSupported`) and have a fallback. They never break the page.
- Safe during HTML export: nothing touches `window` while composing.
- Large features (video, audio, image processing, dates) have their own import, so apps that do not use them pay nothing.
- Works from the keyboard, fits 360px, looks right in dark mode, and follows the reduced motion setting.

---

## Phase 0. Foundation

- [x] Split `modifier.ts` into one file per topic
- [x] `widgetCss()`: every widget brings its own CSS and keyframes, and they are only shipped when used
- [x] `Modifier.attach()`: the base for modifiers that need the real element, such as size observers and gestures
- [x] `index.ts` only forwards what each folder exports
- [x] Own imports for `compose-typescript/files`, `/image`, `/video`, `/audio`, `/permissions`, `/device`, `/date`, `/pwa`. Animation, lazy lists, and paging stay in the main import
- [x] Theme: `MaterialTheme` for part of a page, more color roles and text styles, `Shapes`, `Motion`
- [x] Types shared between lanes: `PermissionState`, `UploadHandle`, `AnimationSpec`, `PagingSource`, `LazyListScope`
- [x] Measuring: composables that rerun, and JavaScript size

---

## Phase 1. Core

### 1A. Compiler and composition — `plugin/`, `runtime/composer.ts`, `runtime/composition-local.ts`
- [x] Lambda memoization in the plugin: a lambda keeps its identity while the values it captures are the same, so the composable that receives it can be skipped. Lambdas that capture a reassigned variable are left out.
- [x] `staticCompositionLocalOf`, `movableContentOf`, `ReusableContent`, `ReusableContentHost`

### 1B. State and how it is kept — `runtime/state*.ts`, `runtime/effects.ts`, `runtime/remember.ts`, `src/saveable/`, `src/i18n/`
- [x] `mutableStateListOf`, `mutableStateMapOf`, `mutableStateSetOf`, with `toMutableStateList` and `toMutableStateMap`
- [x] Comparison policies: `structuralEqualityPolicy`, `referentialEqualityPolicy`, `neverEqualPolicy`
- [x] `LaunchedEffect`, `DisposableEffect`, and `remember` with any number of keys; `SideEffect`; `rememberCoroutineScope`
- [x] `snapshotFlow`, `produceState`, `collectAsState` for `AsyncIterable` sources
- [x] `rememberSaveable`, `Saver`, `listSaver`, `mapSaver`, `rememberSaveableStateHolder`. Kept per browser history entry, so values return after a reload and with the back button.
- [x] `retain` for values that survive moving between pages but are not stored
- [x] `pluralStringResource` (plural rules from `Intl.PluralRules`), `stringArrayResource`

### 1C. Modifier, focus, and gestures — `src/style/modifier/`, `src/ui/layout/`
- [x] Focus: `FocusRequester`, `focusRequester()`, `focusProperties()`, `focusGroup()`, `onFocusChanged()`, `onKeyEvent()`
- [x] Size: `onSizeChanged()`, `onGloballyPositioned()`, `sizeIn()`, `wrapContentSize()`, `matchParentSize()`, `BoxWithConstraints`
- [x] Gestures: `combinedClickable()`, `pointerInput()`, `draggable()`, `anchoredDraggable()`, `transformable()` for pinching and rotating
- [x] Selection: `toggleable()`, `triStateToggleable()`, `selectable()`, `selectableGroup()`
- [x] Look: `rotate()`, `scale()`, `graphicsLayer()`, `blur()`, `drawBehind()`, `basicMarquee()`, `clip(Shape)`
- [x] Scrolling: `rememberScrollState`, `animateScrollTo`, `bringIntoViewRequester()`, `nestedScroll()`
- [x] Full `semantics({ ... })`: role, state, and announcements
- [x] `InteractionSource` with `collectIsHoveredAsState`, `collectIsFocusedAsState`, `collectIsPressedAsState`, `collectIsDraggedAsState`
- [x] `Layout` and `SubcomposeLayout` for custom layouts, `Canvas`, `SelectionContainer`, `DisableSelection`

### 1D. Animation — `src/animation/`
- [x] Springs, `tween`, `keyframes`, `snap`, `repeatable`, `infiniteRepeatable`, and easing curves. The formulas are ported from `animation-core` (Apache 2.0); see `NOTICE`.
- [x] `Animatable`, `animate*AsState` for numbers, colors, and sizes
- [x] `updateTransition`, `rememberInfiniteTransition`
- [x] Enter and exit effects: `fadeIn`, `slideIn`, `scaleIn`, `expandVertically`, their counterparts, and combinations
- [x] `Crossfade`, `AnimatedContent`, `animateContentSize()`

**Done when:**
- A change in one item of a long list reruns fewer composables than in phase 0.
- Animations that only change `transform` and `opacity` do not recompose per frame.
- Hydration and hot reload still pass their tests.

---

## Phase 2. Network and devices

### 2A. Networking and uploads — `src/network/`, `src/files/upload*`
- [x] Upload and download progress, file downloads
- [x] Interceptors, for example for tokens and logging
- [x] Response cache and merging of identical requests; `EventSource` for streams from the server
- [x] `UploadManager`: queue, progress, cancel, retry, and a limit on how many run at once
- [x] Resumable uploads that continue after the connection drops, for large files

### 2B. Image processing — `src/image/process*`
- [x] `processImage`: resize, crop, rotate, change format, and compress by quality or target size. Runs in a Web Worker so the page stays responsive.
- [x] Estimated result size, so people can choose between compressed and original
- [x] Photos end up the right way round, and location data is removed before a photo leaves the device

### 2C. Permissions and devices — `src/permissions/`, `src/device/`
- [x] `rememberPermissionState(name)`: status (`granted`, `denied`, `prompt`, `unsupported`), asking from a click, and following changes the person makes. `rememberMultiplePermissionsState` for several at once.
- [x] Everything in this table

| Capability | Planned API | Needs permission |
|---|---|---|
| Camera and microphone | `rememberCamera`, `CameraPreview`, `rememberMicrophone` | yes |
| Location | `rememberLocation` | yes |
| System notifications | `rememberNotifications` | yes |
| Clipboard | `rememberClipboard` (text and pictures) | when reading |
| Screen recording | `rememberScreenCapture` | yes, every time |
| Motion and orientation | `rememberDeviceMotion`, `rememberDeviceOrientation` | on some devices |
| Persistent storage | `rememberPersistentStorage` | depends on the browser |
| Keep the screen on, full screen, vibration, sharing | `KeepScreenOn`, `rememberFullscreen`, `rememberHaptics`, `rememberShare` | no |
| Network, battery, and whether the tab is visible | `rememberNetworkStatus`, `rememberBattery`, `rememberPageVisibility` | no |
| Bluetooth, USB, serial, MIDI, NFC | `rememberDevicePicker` | yes, and only in some browsers |

**Done when:** an upload that is cut off halfway continues against a real server, and every permission has been tried granted, denied, and unsupported.

---

## Phase 3. Interface

### 3A. Page frame, content, and buttons — `src/ui/scaffold/`, `src/ui/content/`, `src/ui/text/`, `src/ui/button/`, `src/ui/navigation/`
- [x] `Scaffold`, `Surface`, `TopAppBar` (also one that shrinks on scroll), `BottomAppBar`, `NavigationBar`, `NavigationRail`, permanent and modal `NavigationDrawer`
- [x] `FloatingActionButton` and its extended form
- [x] `Card` in three variants, `Badge`, `BadgedBox`, `VerticalDivider`, `ListItem` with icons and supporting text
- [x] Chips: assist, filter, input, suggestion
- [x] `SegmentedButton`, `IconToggleButton`, `SplitButton`, `ButtonGroup`, tonal and elevated variants, `Button({ loading })` that cannot be pressed twice
- [x] `Text`: `fontStyle`, `textDecoration`, `overflow`
- [x] Scrollable tabs and tabs with icons

### 3B. Forms and overlays — `src/ui/form/`, `src/ui/overlay/`
- [x] `TextField`: leading and trailing icons, prefix, suffix, `visualTransformation` such as `Rp 1.000`, character counter
- [x] `TriStateCheckbox`, `RangeSlider`, `VerticalSlider`
- [x] `SearchBar` and a menu you can type in
- [x] `AlertDialog` (title, text, confirm and cancel buttons), `FullScreenDialog`, `ModalBottomSheet`, `BottomSheetScaffold`
- [x] Plain and rich `Tooltip`, `Popup`

### 3C. Loading, paging, files, and images — `src/ui/loading/`, `src/paging/`, `src/files/ui/`, `src/image/ui/`
- [x] `UiStateContent`, which picks loading, empty, failed with a retry button, or the content from one `UiState`
- [x] `LoadingOverlay`; `NavigationProgress`, the line at the top while moving between pages; `Skeleton` shapes for text, lists, cards, and tables. Indicators only appear after a short delay, so they do not flicker.
- [x] `Pager` as the source of paged data (by cursor or page number), with loading, failed, and finished states
- [x] `InfiniteList`: loads the next page on scroll, with a "load more" button as a fallback
- [x] `Pagination`: page numbers, previous and next, rows per page, and the page kept in the address. Added to `Table` with one option.
- [x] `rememberFilePicker` (one, many, types, folders), `FileDropZone`, pasting from the clipboard
- [x] A ready-made `UploadList`, and size and type checks before uploading
- [x] A choice for the person: send compressed or original, with the estimated size
- [x] `ImageCropper` for profile and cover pictures
- [x] `ImageViewer`: full screen, pinch and double-click to zoom, swipe between pictures, keyboard, download

### 3D. Audio and video — `src/video/`, `src/audio/`
- [x] `VideoPlayer`: own controls, captions, speed, volume, full screen, picture in picture, keyboard, and previews while seeking
- [x] `rememberPlayerState` to control playback and read the position
- [x] Muted autoplay while visible, stopping when off screen
- [x] HLS streaming: directly where the browser supports it, through an optional adapter elsewhere
- [x] Video uploads: limits on size and length, a cover picture taken from the video; recording from the camera
- [x] `AudioPlayer`, playlists, lock screen controls, waveforms, short sound effects
- [x] `rememberAudioRecorder` (start, pause, finish, cancel), choosing a microphone, level meter

The coordinator builds `PermissionGate` (the reason before asking, and guidance after a refusal) when merging, because it uses both 2C and 3B.

**Done when:** every component works from the keyboard, fits 360px, and looks right in dark mode, checked in a browser.

---

## Phase 4. Heavy components

### 4A. Lazy lists and the full table — `src/lazy/`, `src/ui/data-table/`
- [x] `LazyColumn`, `LazyRow`, `LazyVerticalGrid`, `LazyVerticalStaggeredGrid` with `items({ key })`, `stickyHeader`, `rememberLazyListState`, and `animateItem()`
- [x] Rows of different heights, no jump when rows are added above (chat), and find in page (Ctrl+F) as far as browsers allow
- [x] `HorizontalPager`, `VerticalPager`
- [x] `rememberScrollState` keeps its position through `rememberSaveable`, as in Compose
- [x] `DataTable` on top of `Table`: sorting, search, filters, row selection, sticky columns, resizable columns, thousands of rows, CSV export, and cards on phones

### 4B. Date and time — `src/date/`
- [x] `DatePicker`, `DateRangePicker`, `TimePicker` in two languages

### 4C. Code splitting, SSR, and installable apps — `plugin/`, `src/app/`, `src/router/`, `src/pwa/`
- [x] Code splitting per page
- [x] SSR per request
- [x] Service worker and manifest, so an app can be installed and has an offline page
- [x] `PushSubscription`: push notifications while the site is closed, and a number on the app icon. The worker's `notificationclick` handler focuses the tab and posts `NOTIFICATION_CLICK` from `compose-typescript/device`, or opens `notification.data.url`

### 4D. Motion and transitions — `src/ui/gesture/`, `src/animation/shared/`, `src/ui/display/`
- [x] `PullToRefreshBox`, `SwipeToDismissBox`
- [x] `dragAndDropSource()`, `dragAndDropTarget()`, and lists that can be reordered, also from the keyboard
- [x] `SharedTransitionLayout`, `sharedElement()`, `animateBounds()`
- [x] Carousel in several styles

Merging: `InfiniteList` moves onto `LazyColumn` without changing how it is used.

**Done when:** a list of 10,000 rows only keeps the rows near the screen on the page, and every component works without a mouse and with a screen reader.

---

## Phase 5. Release

- [ ] **5A.** npm: `compose-typescript`, `create-compose-typescript` with two templates, and the Apache 2.0 license are ready. Publishing is for the owner to do
- [x] **5B.** A documentation website built with compose-typescript itself, with examples to try, at https://ahmadnathanfirdaus.github.io/compose-typescript/
- [x] **5C.** Automatic tests in GitHub Actions, for the framework and the documentation
- [x] **5D.** A review of accessibility, upload security, and speed
  - Security: one high, nine medium, and eight low problems fixed
  - Accessibility: WCAG 2.2 AA as far as automatic checks, the keyboard, and the accessibility tree can tell. A person with a real screen reader has not tried it

---

## What we will not build

`AndroidView`, Android's `WindowInsets`, stylus handwriting, the watch crown, and `Recomposer` belong to devices or are already handled by the browser. Safe areas on phones with a notch use `env(safe-area-inset-*)` from CSS, and are part of `Scaffold`.

## Open decisions

Without an answer, the default applies.

| Question | Default |
|---|---|
| Convert videos on the server? That needs ffmpeg. | No. Videos are stored as they are, with a size limit. |
| HLS in browsers without support needs `hls.js`. | An optional adapter that is not installed by default. |

## Still to check on real devices

Some things cannot be shown by a test DOM or a browser window in the background. They are listed in [device-checks.md](device-checks.md).
