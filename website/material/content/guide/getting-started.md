---
title: Getting started
description: Compose Material comes with compose-typescript. Import a component, give the app a theme, and add the font.
---
> These pages describe version 0.2.0, which is not on npm yet. npm has 0.1.1, which has no Compose Material. The commands below give you that version until 0.2.0 is out.

Compose Material is a part of the package `compose-typescript`. There is nothing else to install.

```bash
npm create compose-typescript@latest my-app -- --design material
```

This starts a website. `--template app` makes an app with a ViewModel, layers, and tests instead. In a project that has the framework already, import what you need:

```ts src/pages/index.ts
import { mutableStateOf, remember } from "compose-typescript";
import { Button, Container, Stack, TextField, Typography } from "compose-typescript/material";

const HomePage = () => {
  const name = remember(() => mutableStateOf(""));
  Container({ as: "main", maxWidth: "sm" }, () => {
    Stack({ spacing: 2, alignItems: "flex-start" }, () => {
      Typography("Who are you?", { variant: "h4", as: "h1" });
      TextField({ label: "Name", value: name.value, onValueChange: (text) => (name.value = text) });
      Button({ variant: "contained", onClick: () => console.info(name.value) }, () => Typography("Save"));
    });
  });
};
export default HomePage;
```

If state and `remember` are new to you, begin with [Composables](framework:/docs/composables).

## The app

```ts src/main.ts
import { createApp } from "compose-typescript";
import { CssBaseline, materialBreakpoints, materialTheme } from "compose-typescript/material";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  layout: (page) => {
    CssBaseline();
    page();
  },
  theme: materialTheme({ colors: { primary: "teal" } }),
  breakpoints: materialBreakpoints,
});
```

- `theme` holds the colors and everything else that all components share. [Theme and dark mode](/guide/theme) shows what is in it. Without it, the components have the default values of Material Design.
- `breakpoints` are the widths at which `{ xs: 12, md: 6 }` changes: 600, 900, 1200, and 1536 px. Without this line they are those of the framework: 640, 768, 1024, and 1280 px.
- `CssBaseline()` gives the page the font, the background, and the text color of the theme. Call it once, in the layout.

## The font

Material Design is made for Roboto. Android has it, and other devices show Helvetica or Arial in its place. A project made with the command above brings the file along. In another one, add it yourself:

```bash
npm install @fontsource-variable/roboto
```

```ts src/theme.ts
import { materialTheme } from "compose-typescript/material";
import roboto from "@fontsource-variable/roboto/files/roboto-latin-wght-normal.woff2?font";

export const theme = materialTheme({
  fonts: { body: { family: "Roboto", files: [roboto] } },
});
```

Your own site sends the file, which has every weight in 45 KB, and no other server hears about your visitors. Text shows at once in a font of the device that is stretched to the same width, so nothing jumps. This file has the letters of western languages. The folder has more of them, and [Themes](framework:/docs/themes#fonts) says how to add several.

Another font works the same way. `fonts.heading` is for the large headings alone.

## Icons

Components bring the few icons that they need themselves. For yours, give `SvgIcon` the path of any icon that is drawn on 24 by 24:

```ts src/icons.ts
import { createSvgIcon } from "compose-typescript/material";

export const HomeIcon = createSvgIcon("M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z");
```

`HomeIcon()` then draws it, in the color and the size of what is around it.

## Where to go next

- [Coming from Material UI](/guide/from-material-ui), when you know that one.
- [Change a component](/guide/changing), from the whole app to a single icon.
- [All components](/components)
