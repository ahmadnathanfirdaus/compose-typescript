---
title: Theme and dark mode
description: One place for colors, text, corners, shadows, and distances, for the whole app or for a part of a page.
components: MaterialTheme
---
A theme holds the values that all components share. Each one is a CSS variable, so a change runs no component again.

```ts src/theme.ts
import { materialTheme } from "compose-typescript/material";

export const theme = materialTheme({
  colors: { primary: "teal", secondary: "#ff7043" },
  corners: { borderRadius: 8 },
});
```

Pass it to `createApp({ theme })`. [Try a theme](/theme) shows the most used values at work, and gives you the code.

## Palette

| Name | For |
|---|---|
| `primary` | The main action, what is on, what is chosen |
| `secondary` | A second accent, such as a floating button |
| `error`, `warning`, `info`, `success` | Messages |
| `backgroundDefault`, `backgroundPaper` | The page, and the sheets on it |
| `textPrimary`, `textSecondary`, `textDisabled` | Text |
| `divider` | Lines |
| `actionActive`, `actionHover`, `actionSelected` | Icons, and rows below the pointer |
| `grey50` to `grey900` | Grays |

One value is enough for the first six. A lighter tone, a darker one, and the text on it are worked out from it, for any color. The color is also made readable where it is text or a line, so a yellow `primary` gives a dark yellow link on white. To choose the tones yourself, give `primaryLight`, `primaryDark`, `primaryContrastText`, or `primaryText`.

> Colors that you give yourself for text are not checked. If you set `textSecondary` or `primaryText`, look at the contrast.

In your own composables use the names: `Modifier.background(Colors.backgroundPaper)`. `colorRole("error")` has all tones of one color.

## Dark mode

The page follows the device, and there is nothing to switch on. A color with one value counts in both modes. Give two where they should differ:

```ts
materialTheme({
  colors: {
    primary: { light: "#00695c", dark: "#80cbc4" },
    backgroundPaper: { light: "#fff", dark: "#1e1e1e" },
  },
});
```

`setColorMode("dark")` of the framework overrides the device and remembers it, and `rememberColorMode()` says what was chosen. In dark mode paper gets lighter with its height, because a shadow can hardly be seen there.

## A part of a page

`MaterialTheme` takes the same options, and `mode`:

::example theme/part

Dialogs and menus that are opened inside follow it.

## Text

`fonts` has `body` and `heading`, and `text` has the thirteen styles of [Typography](/components/typography) by their names:

```ts
materialTheme({
  fonts: { heading: "Georgia, serif" },
  text: { h4: { weight: 700, spacing: "-0.01em" } },
  groups: { textTransform: { button: "none" } },
});
```

The last line takes away the capital letters on buttons and tabs.

## The rest

| In the theme | What it is | In your composables |
|---|---|---|
| `space.unit` | One step, 8 px | `spacing(2)` is two of them |
| `corners.borderRadius` | The corners of nearly everything, 4 px | `Shape.borderRadius` |
| `shadows` | 25 of them, from 0 to 24 | `Shadows[4]` |
| `motion` | Durations and curves | `createTransition("color", { duration: "short" })` |
| `components` | The look of one kind of component | [Change a component](/guide/changing) |
| `density` | How much room there is | [Density](/guide/density) |

For people who asked for less motion, every duration is 0.

## Options

::components
