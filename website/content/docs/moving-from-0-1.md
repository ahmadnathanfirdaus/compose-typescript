---
title: Moving from 0.1
description: Version 0.2 separates the framework from its components with a look. What changes in your app, and the command that does most of it.
---
In version 0.2 the framework and its design system are two things. Everything with a look, from `Button` to `DataTable`, belongs to [Compose UI](ui:/) and is imported from `compose-typescript/ui`. State, layout, pages, and the network stay in `compose-typescript`.

The old imports still work in 0.2, and editors strike them through. They go away in 0.3.

## One command

```bash
npx compose-typescript migrate --check
npx compose-typescript migrate
```

The first line only says what would change. The second one changes the imports, and the CSS variables in style sheets. It touches nothing else in your files, and prints what is left to do by hand.

```ts
// before: import { Button, Column, Text } from "compose-typescript";
import { Column } from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";
```

| In 0.1 | In 0.2 |
|---|---|
| `VideoPlayer`, `SeekBar` from `compose-typescript/video` | `compose-typescript/ui/video` |
| `AudioPlayer`, `Waveform`, `WaveformBar` from `/audio` | `compose-typescript/ui/audio` |
| `DatePicker`, the other pickers, and `LocalDateLabels` from `/date` | `compose-typescript/ui/date` |
| `FileDropZone`, `UploadList`, and the like from `/files` | `compose-typescript/ui/files` |
| `ImageCropper`, `ImageViewer`, `ImageQualityPicker` from `/image` | `compose-typescript/ui/image` |
| `PermissionGate` from `/permissions` | `compose-typescript/ui` |
| `--k-primary`, `--k-shape-small`, `--k-motion-fast` in CSS | `--ui-colors-primary`, `--ui-corners-small`, `--ui-motion-fast` |

## The theme

`createApp({ theme })` took an object with `light` and `dark`. Now it takes a theme, and each color has both values. This part is by hand.

```ts
// before: theme: { light: { primary: "#1f5fd0" }, dark: { primary: "#8db5ff" }, shapes: { small: "8px" } }
createApp({
  pages,
  theme: composeUiTheme({
    colors: { primary: { light: "#1f5fd0", dark: "#8db5ff" } },
    corners: { small: 8 },
  }),
});
```

| In 0.1 | In 0.2 |
|---|---|
| `light`, `dark` | `colors` |
| `fontFamily`, `headingFontFamily` | `fonts: { body, heading }` |
| `shapes` | `corners` |
| `motion` | `motion` |
| `MaterialTheme` | `ComposeUiTheme` |

## The new look

Compose UI looks different: what can be pressed stands out, and what takes something in is sunken. The default accent is orange. `createApp({ theme: composeUiTheme(classicLook) })` brings back the colors, corners, and text of 0.1, with buttons that have no side. How components are built has changed for good, so a few things look different with it too.

These need a look at your pages:

- `Switch` is a checkbox that calls itself a switch, and no longer a `button`. Space changes it, and Enter does not. Tests that read `aria-checked` have to read `checked`.
- `modifier` of `ModalBottomSheet` is for the whole sheet. For the room around the content use `contentPadding`.
- `ToggleButton` is `"tonal"` while it is on.
- Segments are as wide as their words.
- `FloatingActionButton` has the accent color. The small one is 44 px.
- `AssistChip` and `SuggestionChip` without `onClick` or `href` lie flat, because they do nothing.
- Tabs with `variant: "primary"` are keys in the accent color.
- `TopAppBar` keeps its color while the page scrolls, unless you give `scrolledColor`.
- A bar with a color from outside the theme finds a text color that can be read.
- `SearchBar` has the corners of a field.
- The text on a `Badge` is 13 px.

## What the framework itself shows

Without Compose UI, the error screen and the focus ring have the colors of the system. A page that uses anything of Compose UI gets its colors by itself, as before.

## What is new

- [Compose UI](ui:/) has a site of its own, with [everything that can be changed](ui:/guide/changing).
- [Themes](/docs/themes) of your own with `defineTheme`, `ThemeScope`, fonts with their files, and `globalStyles`.
- [Modifiers of your own](/docs/styling#modifiers-of-your-own), and more states: `disabled`, `checked`, `selected`, and others.
- [Basic components](/components/basic-text): fields, choices, dialogs, menus, and tables without a look.
- [Forms](/docs/forms) with rules, lists, and errors from a server.
- [Selects with a search](ui:/components/select), a [context menu](ui:/components/context-menu), [avatars](ui:/components/avatar), [breadcrumbs](ui:/components/breadcrumbs), a [stepper](ui:/components/stepper), a [tree](ui:/components/tree-view), and [more](ui:/components).
- [Tables](ui:/components/data-table) that people can group, arrange, and save as a view.
- [QR codes](/docs/qr), to scan and to show.
- [ErrorBoundary](/docs/errors), errors in the dev server with the line in your source, and hints about mistakes with composables. [ESLint](/docs/eslint) has the same hints.
- [Log](/docs/logging), which is removed from builds where it should be.
- A [developer panel](/docs/dev-panel) in the dev server that says what drew something and why it runs again, and an extension for [VS Code](/docs/vscode).
- [One language per visitor](/docs/languages#one-language-per-visitor) instead of all of them.
- `npm create compose-typescript` has two more [templates](/docs/getting-started): one without Compose UI, and one for a package of components.
