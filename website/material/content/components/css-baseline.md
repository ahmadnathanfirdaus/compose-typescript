---
title: CssBaseline
description: Gives the page the font, the text color, and the background of the theme. Call it once, in the layout.
components: CssBaseline
---
`CssBaseline()` adds no element. It makes plain elements look like the rest of the app.

::example css-baseline/page

## What it changes

- The page has the background, the text color, and the text style `body1` of the theme, also when another theme says something else about the page.
- Letters are drawn smoother on a Mac.
- iPhones do not enlarge text by themselves when they are turned.
- Links and the ring of the focus have the main color.
- Printed pages have a white background.

It needs no reset next to it. What browsers disagree on is already gone in the framework.

## Where to call it

```ts src/main.ts
import { createApp } from "compose-typescript";
import { CssBaseline, materialTheme } from "compose-typescript/material";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  layout: (page) => {
    CssBaseline();
    page();
  },
  theme: materialTheme(),
});
```

## Do and do not

do: Call it before the page, in the layout of the app.
not: Call it in a component that others use in their app. It changes the whole page.
not: Write rules for `body` next to it. Change the [theme](/guide/theme) instead.

## Options

::components
