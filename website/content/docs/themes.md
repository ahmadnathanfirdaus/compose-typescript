---
title: Themes
description: Names for the colors, text styles, spaces, and corners of your app. Each one is a CSS variable, for the whole app or for a part of a page.
---
`defineTheme` gives names to the values of your app. Each one becomes a CSS variable, so a change runs no composable.

```ts
import { createApp, defineTheme, mix } from "compose-typescript";

export const { theme, ThemeScope } = defineTheme({
  colors: {
    paper: { light: "#fff", dark: "#111" },
    ink: { light: "#111", dark: "#eee" },
    soft: (t) => mix(t.colors.ink, 8, t.colors.paper),
  },
  fonts: { text: "system-ui, sans-serif" },
  text: { title: { font: "text", size: "clamp(1.5rem, 4vw, 2.5rem)", weight: 700, line: 1.2 } },
  space: { s: 8, m: 16 },
  corners: { card: 12 },
  groups: { widths: { page: 960 } },
  page: { background: "paper", color: "ink" },
});

export default createApp({ pages: import.meta.glob("./pages/**/*.ts"), theme });
```

In your composables, use the names: `theme.colors.ink`, `theme.text.title`, `theme.space.m`. TypeScript knows them.

- A number means px, and milliseconds in `motion`. Write a text for a number without a unit: `layers: { top: "10" }`.
- `groups` holds whatever fits none of the others. `widths` above becomes `theme.widths.page`.
- `page` says how the page looks where nothing else is said. With `ring`, `placeholder`, and `link` it also sets the colors of the focus, of empty fields, and of links.
- `moreContrast` holds values for people who asked their device for more contrast.
- Two themes on one page need a different `name`.

> The framework does not check whether your colors can be read. Text needs a contrast of 4.5:1 on what is behind it.

## Light and dark

The page follows the device. `setColorMode("dark")` overrides that and remembers it, and `rememberColorMode()` tells what was chosen. A line of script in the page sets it before the first paint, so nothing flashes.

A color with one value counts in both modes.

## Other values for a part

```ts
import { ThemeScope } from "./theme.ts";

ThemeScope({ mode: "dark", colors: { paper: "navy" } }, () => Hero());
```

Dialogs, menus, and tooltips that are opened inside follow it. It takes no room on the page. Inside a paragraph or a table pass `as: "span"` or `as: "tbody"`.

`ProvideTextStyle` does the same for text. Everything inside that brings no style of its own takes this one.

## Fonts

```ts
import { defineTheme } from "compose-typescript";
import inter from "./inter.woff2?font";

export const { theme } = defineTheme({
  fonts: { text: { family: "Inter", files: [inter], fallback: "sans-serif" } },
});
```

`?font` reads the weights and sizes from the file. Text shows at once in a font of the device that is stretched to the same width, so nothing jumps when yours arrives. For several subsets, give each file its `unicodeRange`. A page asks early only for those it has letters for.

## Plain tags

`globalStyles` is for links, selections, and other things without a Modifier. Every Modifier wins from it.

```ts
createApp({
  pages, theme,
  globalStyles: { a: { color: theme.colors.ink }, "::selection": { background: "gold" } },
});
```

## With a design system

Compose UI has a theme of its own, made with `defineTheme` too. It comes along by itself. To change its values, pass `composeUiTheme({ colors: { primary: "teal" } })` as `theme`. The site of Compose UI has [everything that can be changed](ui:/guide/changing).

Compose Material works the same way, with [`materialTheme()`](material:/guide/theme).

An app can have more than one theme: `createApp({ theme: composeUiTheme(), themes: [theme] })`. This site does that, for its serif text and the colors of its code.

`copyTheme(shopTheme, { colors: { accent: "teal" } })` gives a theme of somebody else other values.
