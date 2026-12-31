# Changes

What may change in which version: [Versions](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/versions). What needs your hand is in [From 0.3 to 1.0](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/moving-from-0-3), [From 0.2 to 0.3](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/versions#from-0-2-to-0-3) and [Moving from 0.1](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/moving-from-0-1).

## Next

### Fixed

- A button that is switched off while it has the focus goes on saying so with `aria-disabled` when its `loading` ends, or when a modifier no longer says it. It looked usable to a screen reader, but ignored presses. When it is switched on together with `loading`, it no longer loses what `loading` says.
- A range calendar with two months says the name of the one month that is seen below 768px, and its arrow leads on to the last month that `max` allows. Before, the heading named both months and the arrow stopped one month early, so the last month could not be reached on a phone.

## 1.0.0

**From now on, names and options stay as they are until 2.0.** [Versions](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/versions) says what that covers, and what not.

**It repairs security problems of 0.3.0 and before**, above all for sites with forms, a server of their own, or a service worker with a queue.

### What to look at in your code

**Names, options, and the order of some arguments are different: [From 0.3 to 1.0](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/moving-from-0-3).** `npx compose-typescript migrate` changes most of it, from 0.1, 0.2, and 0.3, and lists the rest.

The build stops now, and says what to do, for a page

- with `export * from`, or with `load`, `actions`, `staticPaths`, or `sitemap` that is not written as `export const load = ...` or `export function load`: the server part could not be kept out of the browser
- outside of a folder named `pages`, for the same reason.

If a password, a key, or an address was written into `loadLayout`, or at the top of a page and used only by its `load()`, it was in the files for the browser. Look for it in your `dist/assets`, and replace it if it is there. What comes from `process.env` was not.

### Security

- A form of `rememberPageForm()` could be sent to another website when somebody followed a prepared link, on pages whose address begins with a name in brackets. An address that begins with several slashes now leads to the one with a single slash.
- A form with a list could keep the server busy for a long time.
- `server.mjs` left files open when visitors went away in the middle of a download. On Bun, a page that was still being sent went on as well.
- `loadLayout`, and what only `load()` used, could be in the browser bundle and in source maps. `src/server/` was not protected with `composeTs({ server: "src/server.ts" })`, without a slash in front, and when it was a link.
- A color or another style value that comes from people could bring more CSS along.
- `Embed` ran `javascript:` addresses. It refuses them now, like `Link`.
- After `clearStoredData()`, requests that were waiting could still go out with the session of the next person, and an answer on its way could still be stored.
- A session could come back when another request renewed it while somebody signed out.
- Any website could stop the dev server with a request to `//`.
- Names of attributes and CSS properties are checked before they are written into HTML.
- `clearStoredState()` also forgets what `rememberSaveable()` kept for the back button.
- A `Form` that is sent before the code of the page has arrived no longer puts its values, passwords included, into the address.
- Links of `BasicPagination` refuse `javascript:` addresses, like all others.

### Added

- An editor for texts with headings, lists, links, code, and pictures: `Editor` in `compose-typescript/ui/editor` and `/material/editor`, and `BasicEditor` in `compose-typescript/editor`. It needs the ProseMirror packages, which only projects with an editor install.
- `EditorContent` shows a saved text without the code of the editor.
- `MarkdownComponents.underline`, and `width` and `height` of a `MarkdownImage`.
- `compose-typescript/embed`: a composable as a custom element for WordPress, React, and plain HTML, with attributes, events, slots, and form fields. `renderIsolated()` does the same without an element. Styles get neither in nor out, and two versions can share a page. The page [Inside other sites](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/embed) also has a way to move a React app over piece by piece.
- The page [Project structure](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/structure): where each file goes, and a test that keeps it that way.
- Types that could not be imported, such as `Router`, `HorizontalAlignment`, and `ErrorScreen`.
- A hint for a page that exports a name without a meaning.
- [Versions](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/versions) says what is promised from 1.0 on.
- A package of its own for smaller pictures, `compose-typescript-pictures`: WebP and AVIF while building, on a server, or in the browser of the visitor, without native code. `picturesForUpload()` in `compose-typescript/image` chooses the place.
- Pictures for shared links, drawn from composables: `export const shareImage = shareCard(...)` from `compose-typescript/share-image`. Exported pages get a file, and a server draws the others when somebody asks.
- `readForm()` in API routes reads a form with files, and no more than `maxBytes`.
- The dev server shows a round button in place of the handle: errors, waste, and compiling at a glance, and a menu with findings, the route, and how it is rendered.
- The developer panel no longer covers the page: the page gets a frame next to it, with the breakpoints of the app, sizes of devices, several sizes at once, and a QR code for a real phone.
- Pages and API routes can take the rest of an address: `pages/docs/[...slug].ts` answers `/docs/a/b` with `params.slug` `"a/b"`.
- Types for common structured data, such as `satisfies ArticleJsonLd`.
- `import hills from "./hills.jpg?picture"` has the size of the file, and smaller pictures with the option `pictures`. The build names pictures that are far too large, and mistakes in `srcSet`.
- The developer panel has the tabs "Findings" and "Recording": waste, growing state, work that goes on after its page is gone, and what a machine can tell about accessibility, each with its line and what to do; what ran after a click, as a file that can be compared with another. It also shows who reads and who writes a state.
- `expectRuns()` and `expectNoLeaks()` in `compose-typescript/testing` keep repairs repaired.
- The developer panel has a tab "Network": what `load()`, actions, and `src/api` did on the server and what they fetched, who asked for what in the browser, realtime messages, the size of the page data, and a form to try a route.
- The developer panel can pretend that requests and `load()` are slow, offline, failed, or empty, for one address or for all.
- New findings: the same request twice at once, a request that waits for another without need, and data of `load()` that nobody reads.
- The tree of the developer panel shows runs and skips, counted from the start of the page.
- "Recomposition does not stop" names who writes and who reads the state. Slower loops are reported as findings.
- The documentation has a [playground](https://ahmadnathanfirdaus.github.io/compose-typescript/playground): write a composable in the browser, see it run, and share it as a link. Live examples open in it.
- Markdown: `compose-typescript/markdown`, and with a look `/ui/markdown` and `/material/markdown`. CommonMark, and from GitHub tables, task lists, strikethrough, and addresses. Every element can be replaced, HTML is shown as text, and addresses are checked. The answer of an AI can grow on the page, and a text that `load()` reads needs no parser in the browser.
- Four more skills for AI assistants: `convert-from-vue`, `convert-from-svelte`, `convert-from-astro`, and `convert-to-compose-typescript` for everything else.
- New projects have `.vscode/launch.json`: F5 starts the dev server and Chrome, and breakpoints stop in composables and in `load()`. The page [Debugging](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/debugging) says how.
- With `site.rss`, the build writes `rss.xml` and adds a link to it in the head of each page.
- `site.robots.disallow` lists paths that crawlers should skip. The build adds the base path to each one in `robots.txt`.

### Changed

- `AnimatedVisibility` and ten others take their options before the content.
- `rememberDelayedVisible()`, `rememberToday()`, `isConnected`, and `visible` and `current` of `SnackbarHostState` are plain values. So are `isNavigating`, `direction`, and `locale` of the router.
- `horizontalAlignment` and `verticalAlignment` only take values that exist.
- `Divider` of Compose UI is gone. `HorizontalDivider` has no space of its own.
- 13 helpers moved to `/building-blocks`, and the frame clock to `/testing`.
- `route` of `rememberRoute()` only has `pattern` and `file`.
- Faster and smaller while it runs: creating 1,000 rows takes about 40 % less time, a server renders long tables several times as fast, and a page with many elements needs about a quarter less memory. The smallest app is 0.9 kB larger.
- What `toProps()` of a modifier gives is shared by all elements with the same chain. Spread it instead of changing it; the dev server refuses changes.
- A name in brackets no longer takes a part with a hidden slash: `/files/secret%2Fa` is not found by `files/[id].ts`. Middleware on `/files/secret/**` did not see such an address. For values with a slash, name the file `[...id].ts`.

### Fixed

- What people type or choose before the code of a page has arrived is no longer erased.
- The last press on a button in that time is done afterwards.
- In Safari, going back to a page that the browser loaded no longer loses its scroll position and what `rememberSaveable` kept. After a reload, Chrome finds the scroll position again too.
- A device in `en-GB` finds the texts of `en`.
- `Image`: `sizes` also counts for `sources`.
- The service worker treats pages in the order of the router.
- `hover(() => Modifier.background(...))`, and the same for `md()` and the others, is an error while developing. It dropped the modifiers before it without a word. Go on from the modifier that you get: `hover((m) => m.background(...))`.
- `aria-` attributes with the value `true` are written as `"true"`. They were empty, which means nothing to a screen reader.
- Safari: dialogs, sheets, menus, and popups give the focus back to the button that opened them.
- A button that its own press switches off keeps the focus, with `aria-disabled` until the focus moves on. A stepper and `UploadList` go to the next step or upload.
- The number of results is announced when typing has stopped, not for every letter. Months, required choices, and "Copied" are no longer said twice or too early.
- A sheet can be dragged by its content when the page behind it is scrolled down, and the last suggestions of a full-screen `SearchBar` end above the keyboard of a phone.
- Lists without markers are lists in Safari too.
- In production, a `javascript:` address or a style value that is not valid is left out and logged. It was an error for the whole page, so one bad entry took a list from everybody. While developing it still is an error.
- The RSS feed leaves out characters that XML does not know.
- `bundleReport` removes its source maps for files that end in `.mjs` too.
- The plugin respects a `server.fs.allow` that is narrower than the project.
- `npx compose-typescript migrate` does not follow links to files outside of the folder.
- The sitemap listed pages whose `meta()` says `noindex`, addresses that only redirect, and pages whose `load()` found nothing. It leaves them out now, also as an alternate of the other languages. For a page made per request, `noindex` still has to be in a plain `meta` object.

## 0.3.0

A server part for your app: forms, API routes, middleware, sessions, and passkeys. Values can stay in the browser, and a build is ready for Vercel, Netlify, and Cloudflare.

Thanks to [Siddardha-CH](https://github.com/Siddardha-CH), [Pybsama](https://github.com/Pybsama), [haseemajaz](https://github.com/haseemajaz), and [ihprokinguni2042-crypto](https://github.com/ihprokinguni2042-crypto), who sent repairs and the guide for people from React.

### What to look at in your code

No name went away. [From 0.2 to 0.3](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/versions#from-0-2-to-0-3) lists the few places where a project may notice something.

### Added

- `createSessions()` in `compose-typescript/server` remembers who is signed in.
- Passkeys: `passkeyRoute()` for the server, and `addPasskey()` and `signInWithPasskey()` in `compose-typescript/passkeys`. `createPasskeys()` in `compose-typescript/passkeys/server` does the same in a server of your own.
- `router.refresh()` gets the data of a page again.
- `composeTs({ deployTo: "vercel" })`, `"netlify"`, or `"cloudflare"` writes what these hosts expect of a site with a server part.
- `export const sitemap = false` keeps a page out of `sitemap.xml`, and a function lists the addresses of a page that is made per request.
- `rateLimit()` and `createRateLimiter()`, and `contentSecurityPolicy()`, in `compose-typescript/server`. `load()`, actions, and routes know the `clientAddress` of the visitor; behind a proxy, set `TRUST_PROXY=1`.
- `router.back()` goes to the page before this one, and to a page of your choice for people who opened this one through a link.
- `rememberViewModel(id, () => new TaskViewModel(id))`: with another `id`, the ViewModel is cleared and made anew.
- `compose-typescript/storage` with `storedStateOf()`: a state that is still there after the browser was closed. It follows other tabs, checks what it reads, converts old values, and works in memory when the browser refuses. `clearStoredState()` forgets everything when somebody signs out. `storedMapOf()` keeps many or large values, such as pictures.
- `src/server.ts` with `createServer()` from `compose-typescript/server`: API routes in `src/api` with `apiRoute()`, and `middleware()` before pages and routes, with values for `load()` through `requestValueOf()`. Changes from other websites are refused. The build fails when middleware is on a page that never reaches the server, and when code of the server is used in the browser.
- A page with `rendering = "server"` can take its forms: `export const actions = { send: formAction(contact, async (values) => { ... }) }`, and `rememberPageForm("send", contact)` in the page. They work without JavaScript, both sides check the same rules, and forms from other websites are refused.
- `composeTs({ bundleReport: true })` says after a build what each page downloads, which part brings the most, and what changed since the report before.
- Two skills for AI assistants, `convert-from-jetpack-compose` and `convert-from-react`, convert a project one screen at a time.
- The page Coming from Compose has a whole screen in Kotlin and in TypeScript, and says what takes the place of NavHost, Retrofit, Room, and Hilt.
- A Coming from React guide compares the same screen and maps familiar React APIs to Compose TypeScript.

### Changed

- The start file of every app is about 0.8 kB smaller. The code of `mutableStateListOf` is only in apps that have such a list, and a build has no polyfill for `modulepreload` anymore: it asked for files that the page asks for at the same moment. `build.modulePreload` brings it back.

### Repaired

- Compose UI `Slider` was only as wide as its label inside a `Column` when it had `...form.field("volume")` or a `supportingText`.
- TypeScript did not know that nothing runs after `redirect()` and `notFound()`.
- `Modifier.horizontalScroll()`, `LazyRow`, and `HorizontalPager` could not scroll inside a `Column` or a `Box`, and made the page too wide. They now take the room that there is.
- `Rules.required()` let a number pass that is `NaN`.
- `autofocus` of a field that appears did nothing after a click beside the controls, when the page had been opened through a link.
- `keepFocusInside()` lost the focus when a row with `animateItem()` was removed. The next row gets it now, as without the animation.
- Screen readers now have a heading for the column of row details buttons. Set `labels.detailsHeader` to give it a name, or the table uses `labels.details` with its caption.
- A data table with local paging and offered page sizes that do not include 20, such as `[10, 25, 50]`, began with 20 rows. It now begins with the first offered size, unless `initialPageSize` was given.
- A test of an app could fail with `window is not defined` when it ended right after a drag or a long press.
- Only pages in `en` and `id` had an `og:locale`. A language with a country, such as `pt-BR`, has one now, and `site: { ogLocales: { ja: "ja_JP" } }` names it for the others.
- Compose Material `Pagination` shows fewer numbers when a narrow row would push the next arrow onto a second line. An explicit `siblingCount` still applies at every width.

## 0.2.1

### Repaired

- `vite build` failed on computers that have Bun and no Node.

## 0.2.0

The framework and its components with a look are two things now. **`npx compose-typescript migrate` changes the imports of an app.**

### Changed

- Everything with a look is in Compose UI: `compose-typescript/ui`, and `/ui/date`, `/ui/files`, `/ui/image`, `/ui/video`, `/ui/audio`. The old imports are gone.
- Compose UI has a look of its own, called Relief. `composeUiTheme(classicLook)` brings back most of the old one.
- `createApp({ theme })` takes a theme made with `composeUiTheme()` or `defineTheme()`, and no longer an object with `light` and `dark`. `MaterialTheme` is now `ComposeUiTheme`.
- What closes stays on the page until its animation is over. Tests that look right after closing have to [wait, or ask for less motion](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/testing#things-that-leave).
- `Switch` is a native checkbox. Tests that read `aria-checked` have to read `checked`.
- `modifier` of `ModalBottomSheet` is for the whole sheet; `contentPadding` is the room around its content.

### Added

- **Themes:** `defineTheme`, `ThemeScope`, `copyTheme`, fonts with their files, `globalStyles`, and `extendModifier` for modifiers of your own.
- **Every component of Compose UI can be changed:** in the theme, with `components`, `colors`, and `parts`, or with a `modifier`, which always wins.
- **Basic components:** fields, choices, dialogs, menus, and tables that behave and have no look. Also `BasicMenubar`, `BasicSpeedDial`, `BasicTransferList`, `BasicSnackbarHost`, `BasicModalNavigationDrawer`, `BasicDismissibleNavigationDrawer`, `BasicPagination`, `BasicRating`, `BasicToggleButtonGroup`, `BasicAvatarGroup`, `BasicBadgedBox`, and `BasicMenuList`. Compose UI is built on them.
- **Tools for design systems:** `defineLooks` in `compose-typescript/building-blocks` gives the components of any design system `colors`, `parts`, and `components` in its theme, and a `modifier` that always wins. Several of them on one page do not mix. A theme can also say what an option is where nobody gives it: `components: { button: { variant: "contained" } }`. `tweenFromTheme` reads the speed of animations from a theme.
- **Compose Material**, a second design system: `compose-typescript/material` has the names, variants, and default look of Material UI, written on this framework. It starts with `materialTheme`, `MaterialTheme`, `CssBaseline`, `Box`, `Container`, `Grid`, `Stack`, `Paper`, `Typography`, `Link`, `Button`, `IconButton`, `ButtonGroup`, `Fab`, `SvgIcon`, the transitions `Fade`, `Grow`, `Slide`, `Zoom`, and `Collapse`, and `ripple()` for whatever can be pressed. For forms it has `TextField`, `Select`, `Autocomplete`, `NumberField`, `Checkbox`, `Radio`, `Switch`, `Slider`, `Rating`, `ToggleButton`, `TransferList`, `FormGroup`, `FormControlLabel`, `FormLabel`, and `FormHelperText`, which take `form.field()`. To show things it has `List`, `Table` (from its columns or from its parts), `Card`, `Accordion`, `Chip`, `Avatar`, `Badge`, `Divider`, `ImageList`, `Masonry`, and `Timeline`, and for messages `Dialog`, `Snackbar`, `Alert`, `Tooltip`, `Backdrop`, `CircularProgress`, `LinearProgress`, and `Skeleton`. To get around it has `AppBar`, `Drawer`, `BottomNavigation`, `Tabs` (also as links), `Breadcrumbs`, `Menu`, `Menubar`, `ContextMenu`, `Pagination`, `TablePagination`, `SpeedDial`, `Stepper`, `MobileStepper`, `Popover`, `Modal`, and `Scaffold`, which puts a page together. A page with one design system downloads nothing of the other one.
- **Data and dates in Compose Material:** `DataGrid` and `RichTreeView`, and in `compose-typescript/material/date` `DatePicker`, `TimePicker`, `DateTimePicker`, and `DateRangePicker`, whose fields can be typed in, with `DateCalendar`, `DateRangeCalendar`, `TimeClock`, `MultiSectionDigitalClock`, `StaticDatePicker`, and `StaticTimePicker`. For them the framework got `BasicDateTimeField` and `BasicTimeList`.
- `StaggeredGrid`, for cards of different heights that are right in the exported HTML, and `floatingLabel()`, for a label that moves out of the way of the text. `pageSlots` can show more pages at both ends.
- **Tables and dates for any design system:** `BasicDataTable`, and in `compose-typescript/date` `BasicCalendar`, `BasicTimePicker`, `BasicDateField`, and `BasicTimeField`. They have the behavior, the keyboard, and the structure of `DataTable` and the date pickers, which are built on them now, and no look.
- `SnackbarHostState`, `DataTableState`, and the types of a table, such as `DataColumn` and `DataTableQuery`, are in `compose-typescript`, so a ViewModel needs no design system for them. The words are there too: `LocalDataTableLabels`, and `LocalDateLabels` in `compose-typescript/date`.
- **Opening and closing:** `Accordion`, `TreeView`, and vertical `Stepper` slide open and closed, and so do messages under fields, items of an `UploadList`, chips of a `MultiSelect`, and the filters, details, and selection bar of a `DataTable`. Its groups fade. The speed comes from `motion` in the theme, `animationSpec: null` switches it off for one component, and nothing moves for people who asked for less motion. For your own: `ExpandableContent`, `AnimatedItems`, `rememberExpansion`, and `animationSpec` of `BasicDisclosure` and `BasicTreeView`.
- **Forms:** `rememberFormState` with rules, lists, several steps, checks on a server, any Standard Schema library, and a question before unsaved changes are lost.
- **Components:** `SearchableSelect`, `MultiSelect`, `ContextMenuArea`, `Avatar`, `Breadcrumbs`, `Stepper`, `NumberStepper`, `OtpField`, `TreeView`, `EmptyState`, `Rating`, `Timeline`, `Kbd`, `CodeBlock`.
- **Tables:** `Table` sorts. `DataTable` has columns that can be moved, pinned, and grouped, and views that can be saved.
- **Charts:** bars, lines, areas, pies, scatter and bubble charts, radar charts, gauges, and sparklines without a look, in `compose-typescript/charts`. They are SVG in the exported HTML and right in every width before any script. The arrow keys go through the values, and every chart comes with a table for screen readers. `BasicChart` and its parts make one of your own.
- **Charts with a look:** `BarChart`, `LineChart`, `AreaChart`, `ComboChart`, `ScatterChart`, `PieChart`, `RadarChart`, `Gauge`, and `Sparkline`, in `compose-typescript/ui/charts` and `compose-typescript/material/charts`. The data and options are the same, so changing the import changes the look. Eight colors follow the accent of the theme, are told apart by people who are color blind, and get patterns in contrast themes and in print.
- **QR codes:** `rememberQrScanner`, `QrScanner`, and `QrCode`, in `compose-typescript/qr`.
- **Errors:** `ErrorBoundary`, `onError`, errors in the dev server with the line in your source, and hints about mistakes with composables, also for ESLint and oxlint.
- **`Log`** with levels and tags, and an option that takes it out of builds.
- **A skill for AI assistants**, such as Claude Code, Cursor, and Codex: rules, examples, and every public name to search. It is in the package, so its version always fits. [How to use it](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/ai-assistants).
- **Tools:** a developer panel in the dev server (Alt+Shift+C). `npm create compose-typescript` asks for a website, an app, or a package of components, and for Compose UI, Compose Material, or no design system: `--template app --design material`. A project with Compose Material brings the font Roboto along.
- **Languages:** `translations: { en: () => import("./values-en/strings.json") }` downloads a language only for those who read it.
- Errors and hints on `Checkbox`, `Switch`, `RadioGroup`, and `Slider`.
- `rememberMediaQuery` and `rememberIsScreenFrom`. `LinkButton` takes a `locale`, and the `error` of `lazyComposable` gets the arguments.
- Sites for [Compose UI](https://ahmadnathanfirdaus.github.io/compose-typescript/ui/) and [Compose Material](https://ahmadnathanfirdaus.github.io/compose-typescript/material/), each with a page to try a theme.

### Repaired

- The dev server forgot the choice of light or dark after a reload.
- On an exported site, an unknown address in the second language showed the data of the layout in the first. There is a `404.html` per language now.
- A redirect of an exported page lost what comes after the `?`.
- `AnimatedVisibility` with `expandVertically()` jumped by its border, its margins, and the gap of the `Column` around it.
- The state of components from npm packages could end up in another component, without an error. Linked packages work too.
- One component with an error emptied the whole page in the dev server.
- A modifier inside `hover`, `focus`, `active`, or a screen size applied all the time when it came through `then()`.
- `SearchBar` was too tight, and showed an empty box without suggestions.
- A sheet that was swiped away could not be opened again, and submenus closed on the way to them.
- `<select>` with groups showed the wrong value.
- Page Down in long tables sometimes did nothing.
- `navigate("/projects")` left the folder of an app with a `base`.
- The dev server did not notice new and deleted pages.
- `Divider` in a menu could not be seen, and an `IconButton` in a narrow place lost its width.
- In Safari, a form with mistakes did not go to the first one when its button was clicked on a page with a skip link.

## 0.1.1

The first version on npm that can be used: `compose-typescript`, and `create-compose-typescript` with two templates.
