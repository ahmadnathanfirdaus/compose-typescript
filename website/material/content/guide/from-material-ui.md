---
title: Coming from Material UI
description: Names, variants, and default values are the same as in Material UI for React. This page lists what is called differently.
---
Compose Material has the components of Material UI for React with the same names, variants, and default values. It is another implementation, and no code is from there. You write composables in place of JSX:

```ts
Button({ variant: "contained", startIcon: () => SaveIcon(), onClick: save }, () => Typography("Save"));
```

## How things are said

| Material UI | Here |
|---|---|
| `children` | The last argument, a function: `() => Typography("Save")` |
| Text between tags | `Typography("Save")`. Inside of a button it takes the style of the button |
| `sx`, `style`, `className` | `modifier`: `Modifier.padding(16)` |
| `slotProps`, classes of a part | `parts`: `parts: { startIcon: Modifier.size(20) }` |
| `component="h1"` | `as: "h1"` |
| `disabled` | `enabled: false` |
| `onChange={(e) => set(e.target.value)}` | `onValueChange: (text) => set(text)` |
| `onChange` of a checkbox or a switch | `onCheckedChange: (on) => set(on)` |
| `onClose` of a dialog, menu, or drawer | `onDismissRequest` |
| `aria-label` | `contentDescription`. Where a name is needed, TypeScript asks for it |
| `error` with `helperText` | `error: "Too short"`. The text is the message, and null means that all is well |
| `useState`, `useEffect` | `remember(() => mutableStateOf(0))`, `LaunchedEffect`, `DisposableEffect` |

`xs`, `sm`, `md`, `lg`, and `xl` work as you know them, with `breakpoints: materialBreakpoints` in `createApp()`.

## Theme

| Material UI | Here |
|---|---|
| `createTheme()` with `ThemeProvider` | `materialTheme()` in `createApp({ theme })` |
| A `ThemeProvider` around a part | `MaterialTheme({ ... }, content)` |
| `palette.primary.main` | `colors.primary` |
| `palette.mode`, `useColorScheme()` | The device decides. `setColorMode()`, `rememberColorMode()` |
| `components.MuiButton.defaultProps` and `styleOverrides` | `components.button`, for both |
| `theme.spacing(2)` | `spacing(2)` |
| `shape.borderRadius` | `corners.borderRadius` |
| `typography.h1` | `text.h1` |
| `useTheme()` | `Colors`, `TextStyles`, `Shadows`. They are CSS variables, so nothing has to be asked for |

See [Theme and dark mode](/guide/theme).

## Components that work differently

| Material UI | Here |
|---|---|
| `<Stepper>` with a `<Step>` for each | `Stepper({ steps: [{ label: "Address" }, { label: "Payment" }], ... })`. With content you [draw each step](/components/stepper#below-each-other) yourself |
| `Popper` | `BasicPopup` of the framework, without a look. With paper, a [Popover](/components/popover) |
| `anchorEl` of a menu or popover | The element around it. `anchor` takes another one, or a point |
| `anchor="left"` of a `Drawer` | `anchor: "start"`, which follows the reading direction. There is also `variant: "mini"` |
| `page` of `TablePagination`, which begins at 0 | [Begins at 1](/components/pagination), as in `Pagination` |
| `<TableContainer component={Paper}>` | `TableContainer({ elevation: 1 }, ...)`. With `elevation`, `variant`, or `colors` it is paper by itself |
| `RichTreeView` and `SimpleTreeView` | [RichTreeView](/components/tree-view), always from data: `nodes`, with `id`, `label`, and `children` |
| `DatePicker` with a part for day, month, and year | [One field for free text](/components/date-picker#what-people-can-type). The value is a text such as "2026-12-26", so there is no adapter for a library |
| `Autocomplete`, whose value is an option | [The value is its id](/components/autocomplete), or a list of ids with `multiple` |
| `Snackbar` with `open` and `autoHideDuration` | [One place in the layout](/components/snackbar), with a `SnackbarHostState` that you send messages to. A new message takes the place of the one before |
| The charts and the grid of MUI X | [Charts](/components/charts) and [DataGrid](/components/data-grid) are part of this package, with names of their own for the data |

## What the framework has in its place

These have no component here, because the framework does the same or nobody needs them.

| Material UI | In its place |
|---|---|
| `NoSsr` | `export const rendering = "browser"` for a page. For one part, `lazyComposable()` or a state that a `LaunchedEffect` changes |
| `Portal` | Nothing. Dialogs, menus, and tooltips are in the top layer of the browser, wherever you write them |
| `ClickAwayListener` | `onDismissRequest` of a `Popover`, `Menu`, or `Dialog` |
| `FocusTrap` | `Modal` and `Dialog` keep the focus by themselves |
| `useMediaQuery` | `Modifier.md((m) => ...)` for a look, `visibleIn({ from: "md" })` to show and hide, and `rememberMediaQuery()` for the rest. The first two are plain CSS and right in the exported HTML |
| `useScrollTrigger` | `hideOnScroll` and `elevateOnScroll` of `AppBar` |
| `TextareaAutosize` | `TextField({ multiline: true })`, or `BasicTextArea` without a look |
| `InitColorSchemeScript` | Nothing. The framework sets the mode before the first paint |
| `styled()` | A function that calls a component with your `modifier` |
| `GlobalStyles` | `globalStyles` in `createApp()` |

## Transitions

`Fade`, `Grow`, `Slide`, `Zoom`, and `Collapse` take what is open first and the content second:

```ts
Fade(isOpen.value, () => Paper(() => Typography("Hello")));
```

Each one is an element of its own around the content. In Material UI, it puts its style on the child. So give `modifier` to the transition when a size or a place belongs to the outer element. What is closed is not on the page.

## What is different on purpose

- A colored text or line is made readable when the color of your theme is too light for it.
- Buttons without words, such as the one that closes an `Alert`, have no English name built in. TypeScript, or a message while you develop, asks for one.
- `Scaffold` puts an app bar, a drawer, and the content together.
- There is no package of icons. `SvgIcon` draws a path that you give it.
