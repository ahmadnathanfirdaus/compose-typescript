# Changes

What may change in which version: [Versions](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/versions). Every change that needs your hand is in [Moving from 0.1](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/moving-from-0-1).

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
