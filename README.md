# compose-typescript

A TypeScript web framework that is written like Jetpack Compose. The result is plain HTML and CSS, not canvas or Wasm.

Status: **early**. It runs the [sample projects](#sample-projects) below, which are large, but few people have used it so far. What may change in which version is in [Versions](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/versions).

```ts
import { Column, Modifier, mutableStateOf, remember } from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";

const HomePage = () => {
  const count = remember(() => mutableStateOf(0));

  Column({ modifier: Modifier.fillMaxWidth().padding(24) }, () => {
    Text(`Clicked ${count.value} times`);
    Button({ onClick: () => count.value++ }, () => Text("Add"));
  });
};
export default HomePage;
```

**[Documentation](https://ahmadnathanfirdaus.github.io/compose-typescript/)** of the framework, and of its two design systems, **[Compose UI](https://ahmadnathanfirdaus.github.io/compose-typescript/ui/)** and **[Compose Material](https://ahmadnathanfirdaus.github.io/compose-typescript/material/)**, with live examples

## Start a project

You need Node 22.12 or newer.

> Version 0.2.0, which this page describes, is not on npm yet. npm has 0.1.1, where every component is imported from `compose-typescript`.

```bash
npm create compose-typescript@latest
```

It asks for a folder, what you want to make, and which design system you want to use, and writes the files. `npm init compose-typescript`, `npx create-compose-typescript`, and `bun create compose-typescript` do the same. To answer in advance:

```bash
npm create compose-typescript@latest my-app -- --template app --design material
```

| `--template` | What you get |
|---|---|
| `site` | a website: pages that are exported to HTML, with a layout, and data that is loaded while building |
| `app` | an app that runs in the browser, with a ViewModel, the layers domain, data, and presentation, and tests |
| `library` | a package of components for others, with a page to try them, and tests |

| `--design` | What it looks like |
|---|---|
| `compose-ui` | Compose UI, where height says what can be pressed |
| `material` | Compose Material, the components of Material Design |
| `none` | a design of your own: a theme, and components drawn on the Basic ones. Nothing of a design system is downloaded |

## Add it to a project

```bash
npm install compose-typescript
npm install --save-dev vite typescript
```

You need Vite 8 or newer. Its plugin does the work of the Compose compiler:

```ts
import { defineConfig } from "vite";
import composeTs from "compose-typescript/vite";

export default defineConfig({ plugins: [composeTs()] });
```

The other files are in [Getting started](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/getting-started).

## With an AI assistant

No model has learned this framework, so there is a skill for Claude Code, Cursor, Codex, and others in [`skills/`](https://github.com/ahmadnathanfirdaus/compose-typescript/tree/main/skills/compose-typescript). It comes with the package, and new projects point to it: [AI assistants](https://ahmadnathanfirdaus.github.io/compose-typescript/docs/ai-assistants). To add it to another project:

```bash
npx skills add ahmadnathanfirdaus/compose-typescript
```

## Sample projects

| Project | What it shows |
|---|---|
| [Rukun](https://github.com/ahmadnathanfirdaus/rukun) | A social network that runs as an app: feed, stories, realtime chat, groups, events, a marketplace. How a large app is divided, with most of Compose UI, its own API, and dummy data |
| [Teduh](https://github.com/ahmadnathanfirdaus/teduh) | The website of a car maker that does not exist, in two languages, exported to HTML. A look of its own on Basic components, pictures, a film, and forms |

## Working on the framework

You need [Bun](https://bun.sh) 1.3+.

```bash
bun install
bun run test
bun run typecheck
```

To try changes in an app right away, run `bun link` here once, and use `"compose-typescript": "link:compose-typescript"` in the `package.json` of the app.

`npm pack` and `npm publish` add declaration files in `types/` and remove them afterwards. Apps that link the folder read the types from `src/`, so they never see old ones.

`create/` is the package behind `npm create compose-typescript`. It has the same version as the framework, and its templates ask for that version. A project is put together from a few folders in `create/templates`, so nothing is there twice. `tests/create.test.ts` checks all of that, and builds every combination. How to release both is in [docs/releasing.md](https://github.com/ahmadnathanfirdaus/compose-typescript/blob/main/docs/releasing.md), and what changed in [CHANGELOG.md](https://github.com/ahmadnathanfirdaus/compose-typescript/blob/main/CHANGELOG.md).

```text
create/                npm create compose-typescript, and its templates
cli/                   npx compose-typescript migrate
skills/                the skill for AI assistants; scripts/make-skill-api.mjs writes its list of names
vscode/                the extension for VS Code
website/               the documentation of the framework, of Compose UI, and of Compose Material
plugin/                Vite plugin: call-site keys, lambda memoization, HTML export, server output, hot reload, PWA
src/runtime/           state, composer, remember, effects
src/saveable/          rememberSaveable, retain
src/host/              render targets: the browser DOM and an HTML string
src/style/             Modifier, theme, atomic CSS
src/animation/         springs, tweens, transitions
src/html/              typed HTML attributes
src/foundation/        elements, layout, pictures, drag and drop, without a look
src/basic/             behavior without a look: buttons, fields, dialogs, menus, tables
src/building-blocks/   what Basic components are made of, for packages of components
src/ui/                Compose UI: the components with a look, and their theme
src/material/          Compose Material: the same for the look of Material Design
src/lazy/, src/paging/ long lists and paged data
src/router/            routes from the pages folder
src/app/               createApp, <head>, sitemap, pages per request
src/pwa/               installing, updates, push messages, and the service worker
src/i18n/              strings.json and languages
src/viewmodel/         ViewModel, UiState
src/network/           HttpClient, realtime connection
src/testing/           helpers for testing apps
```

The framework (`compose-typescript`) and its design systems, Compose UI (`compose-typescript/ui`) and Compose Material (`compose-typescript/material`), are three things. The framework has no look, and an app only downloads what it uses. Compose Material belongs to neither MUI nor Google. `npx compose-typescript migrate` changes the imports of an app that was written for 0.1.

Larger features have their own import, so apps only load what they use: `compose-typescript/network`, `/files`, `/image`, `/video`, `/audio`, `/permissions`, `/device`, `/date`, `/pwa`. What people see of them is in `compose-typescript/ui/files`, `/ui/image`, `/ui/video`, `/ui/audio`, and `/ui/date`.

What comes next is in [docs/roadmap.md](https://github.com/ahmadnathanfirdaus/compose-typescript/blob/main/docs/roadmap.md). What still needs a check on a phone or in Safari is in [docs/device-checks.md](https://github.com/ahmadnathanfirdaus/compose-typescript/blob/main/docs/device-checks.md).

## App architecture (MVVM, three layers)

```text
src/
  domain/         models, repository interfaces, business rules. Imports nothing from outside.
  data/           repository implementations and DTOs. Only knows domain.
  presentation/   pages, ViewModels, components. Does not know data.
  di/             the only place that connects data to domain.
  resources/      values/strings.json (first language) and values-en/strings.json (English)
```

### Pages

```ts
export const load = ({ locale, signal }: LoadContext) => projects.list(locale, signal);

export const meta: PageMetaBuilder<typeof load> = ({ locale }) => ({
  title: getString(locale, "projects_title"),
});

const ProjectsPage = ({ data }: PageProps<typeof load>) => {
  const vm = rememberViewModel(() => new ProjectsViewModel(data));
  ProjectsScreen(vm);
};
export default ProjectsPage;
```

- `load()` runs at build time and in the dev server, never in the browser. Its result is embedded in the HTML, and reused through `data.json` when moving between pages. Write it as `export const load` or `export function load` in the page itself.
- `staticPaths()` is required for dynamic routes such as `[slug].ts`.
- `notFound()` inside `load()` shows the 404 page, `redirect("/elsewhere")` goes to another one.
- `rememberNavigationBlocker(hasChanges)` holds people on a page with unsaved changes, also for the back button and closing the tab.

### One file per page

```ts
createApp({ pages: import.meta.glob("./pages/**/*.ts") });                  // each page is downloaded when it is opened
createApp({ pages: import.meta.glob("./pages/**/*.ts", { eager: true }) }); // everything in the first download
```

The HTML names the files its page needs, so they arrive together. Links fetch their page on hover and focus, and on fast connections (which only Chrome and Edge report) once they are in view; nothing is fetched early with data saver on. When a file is gone after a deployment, the page is loaded once from the new version.

Heavy parts can have their own file as well:

```ts
const VideoPost = lazyComposable(() => import("./video-post.ts"), { placeholder: () => Skeleton({ height: 240 }) });
```

Import a file of your own there, not `compose-typescript/video` as a whole: an entry that is imported this way brings everything it exports.

### Pages per request

A page is exported once for everyone, unless it says otherwise:

```ts
export const rendering = "server"; // or "browser": nothing but the start file, renders on the device
export const cacheControl = "public, s-maxage=60"; // the default keeps it out of shared caches

export const load = ({ request, cookies, response }: ServerLoadContext) => {
  if (!cookies.get("session")) redirect("/sign-in");
  return dashboardFor(request);
};
```

`createApp({ rendering: "server" })` makes this the default. With `export const streaming = true` the layout and `Placeholder()` are sent first and the page follows; its status is then always 200. Variables at the top level of a module are shared by all visitors, so keep personal data in `load()` and `remember`.

`vite build` writes the public files to `dist` and the server part to `dist-server`. Ignore both in git, and never make `dist-server` public.

- **Node or Bun:** `PORT=3000 ORIGIN=https://example.com node dist-server/server.mjs` serves both.
- **Edge runtimes:** deploy `dist-server/handler.mjs`, which has `export default { fetch }` and `export const handler`. Serve `dist` as static files, and send everything that is not a file to the handler.

### ViewModel and network

```ts
class ArticlesViewModel extends ViewModel {
  readonly results = mutableStateOf<UiState<Article[]>>(UiState.loading);

  constructor(private readonly articles: ArticleRepository, private readonly locale: string) {
    super();
  }

  refresh() {
    this.viewModelScope.launch(async (signal) => {
      this.results.value = UiState.success(await this.articles.search("", this.locale, signal));
    });
  }
}
```

`createHttpClient()` from `compose-typescript/network` handles JSON, time limits, cancellation, and retries for GET. Every failure is an `HttpError`. It also reports upload and download progress, downloads files, runs interceptors (for example `bearerToken()`), and caches GETs when asked to. `createRealtimeClient()` (WebSocket) and `createEventStream()` (server-sent events) reconnect by themselves.

`createUploadManager()` from `compose-typescript/files` runs uploads in a queue with progress, pause, and retry. Large files can go in parts that continue after a lost connection.

### Components

| Kind | From `compose-typescript` |
|---|---|
| Page | `Scaffold`, `TopAppBar`, `NavigationBar`, `NavigationRail`, drawers, `NavigationSuiteScaffold` (switches by width with CSS only) |
| Content | `Card`, `Surface`, `Badge`, chips, `ListItem`, `Tabs`, `Table` with pages |
| Buttons | `Button` (five variants, `loading`), icon, toggle, segmented, split, and floating buttons |
| Forms | `TextField` with icons, prefix, and formats such as `1.000.000`, `Autocomplete`, `SearchBar`, sliders |
| Overlays | `Dialog`, `AlertDialog`, `FullScreenDialog`, `ModalBottomSheet`, `DropdownMenu`, `Tooltip`, `Popup` |
| Loading | `UiStateContent`, `LoadingOverlay`, skeletons, `Pager` with `InfiniteList`, `Pagination` |

`compose-typescript/files` adds a file picker, a drop zone, and an upload list; `compose-typescript/image` a cropper, a viewer, and a quality picker.

### Gestures and transitions

`PullToRefreshBox`, `SwipeToDismissBox`, `ReorderableColumn`, `ReorderableRow`, `ReorderableGrid`, and `dragAndDropSource()` with `dragAndDropTarget()` work with a mouse, a finger, and the keyboard. `SharedTransitionLayout` with `sharedElement()` lets a photo grow from a list into a page, and `PageTransition` in the layout animates moving between pages. With reduced motion, things change at once.

### Dates and times

`compose-typescript/ui/date` has `DatePickerField`, `DateRangePicker`, `TimePickerField`, `DateTimePickerField`, and the calendars themselves. People can type a date in the order of their language or choose one. Values are plain strings such as `"2026-12-26"`; `toInstant()` turns them into a moment in a time zone. Give the words once per language through `LocalDateLabels` from `compose-typescript/date`, which also has everything for calculating with dates.

### Video and audio

`VideoPlayer` and `rememberVideoRecorder()` come from `compose-typescript/video`; `AudioPlayer`, playlists, waveforms, and `rememberAudioRecorder()` from `compose-typescript/audio`. All times are in milliseconds. For HLS in browsers that cannot play it, pass a `streamAdapter`; there is an example for hls.js in `src/video/video-source.ts`.

The pages under `/lab` in `apps/playground` show every component in its states.

### Images, permissions, and devices

`processImage()` from `compose-typescript/image` resizes, crops, rotates, and compresses pictures in a worker, and removes location data. `estimateSize()` tells people how large each choice will be.

```ts
const { file } = await processImage(photo, IMAGE_PRESETS.medium);
```

`rememberPermissionState("camera")` from `compose-typescript/permissions` follows a permission and asks for it. `compose-typescript/device` has the camera, microphone, location, clipboard, sharing, and more. Every one of them has `isSupported`, and stops by itself when the screen closes.

### Languages

The first language in `i18n.locales` has no URL prefix; the others do (`/en/projects`). Interface text lives in `strings.json`, content in the backend.

```ts
Text(stringResource("projects_count", 6)); // "%s projects"
```

### State that survives

- `remember` lasts while the composable is shown.
- `rememberSaveable` also survives a reload and the back button. It starts clean on a new visit.
- `retain` survives moving to another page and back, but not a reload.

### App mode

```ts
createApp({ rendering: "app", /* ... */ });
```

In this mode the build writes a single HTML shell and every page renders in the browser. It suits apps that need signing in. The host has to send all page addresses to `index.html`. Without this option every page is exported to HTML.

### Installable apps

```ts
composeTs({
  pwa: {
    name: "My app", icons: ["/icon-192.png", "/icon-512.png", { src: "/icon-maskable.png", purpose: "maskable" }],
    offline: "/offline",                       // an exported page; not needed in app mode
    rules: { "/media/**": "cache-first" },     // nothing from an API is stored without a rule
    queue: { paths: ["/api/messages/**"] },    // sent later when there is no connection
  },
});
```

The build checks the options and writes `manifest.webmanifest` and `sw.js`. Let the host send `sw.js` and HTML with `Cache-Control: no-cache`. The hooks are in `compose-typescript/pwa`: `rememberAppUpdate`, `rememberInstallPrompt`, `rememberPushSubscription`, `rememberAppBadge`, and `rememberQueuedRequests`. Call `clearStoredData()` when someone signs out.

Push messages of the form `{ title, body, iconUrl, href, tag }` are shown as they are. For another form, set `worker: "/src/worker.ts"` and call `installWorker({ push: { toNotification } })` from `compose-typescript/pwa/worker` there. `dev: true` runs the worker in the dev server too.

To take the service worker away from everyone who has it, build with `pwa: { ..., remove: true }`.

## Differences from Compose

- State is read through `.value`, because TypeScript has no counterpart of `var x by remember`.
- Composables are recognized by name: a capital letter, or `remember...` and `...AsState` when they return a value.
- `padding().background()` equals `background().padding()`, because all modifiers land on one HTML element. Wrap with `Box` when you need separate layers.
- Call composables directly by name. `Tabs.Item()` or `list[i]()` work, but get no call-site key.

## Hot reload

Editing the inside of a composable shows at once and keeps the state. A `remember` whose body was edited is reset, the others are not. The page reloads fully when something other than a composable changes: a class, a constant, `meta`, `load`, or files such as `domain/` and `strings.json`.

## License

[Apache 2.0](https://github.com/ahmadnathanfirdaus/compose-typescript/blob/main/LICENSE). The animation formulas are translated from AndroidX, which has the same license. See [NOTICE](https://github.com/ahmadnathanfirdaus/compose-typescript/blob/main/NOTICE).
