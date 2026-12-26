---
title: Next to Compose UI
description: Both design systems can be in one app, and even on one page. How their names and themes stay apart.
---
[Compose UI](ui:/) is the other design system of compose-typescript. The two know nothing of each other, so an app can use both: a shop in one, its back office in the other, or one player from Compose UI on a page in Material.

> One design system per screen is easier on the eyes. Mix them to move an app from one to the other, or for a component that only one of them has.

## Names

Both have a `Button`, a `Card`, and more. Rename one of them where a file needs both:

```ts src/pages/album.ts
import { Button, Typography } from "compose-typescript/material";
import { Button as UiButton, Text } from "compose-typescript/ui";

const AlbumPage = () => {
  Button({ variant: "contained", onClick: () => {} }, () => Typography("Material"));
  UiButton({ onClick: () => {} }, () => Text("Compose UI"));
};
export default AlbumPage;
```

Use `Typography` inside of Material components and `Text` inside of those of Compose UI. Each takes the style of its own surroundings.

## Two themes

The one in `theme` decides how the page itself looks: its background, text, and links. The other one goes into `themes`:

```ts src/main.ts
import { createApp } from "compose-typescript";
import { materialBreakpoints, materialTheme } from "compose-typescript/material";
import { composeUiTheme } from "compose-typescript/ui";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  theme: materialTheme({ colors: { primary: "teal" } }),
  themes: [composeUiTheme({ colors: { primary: "teal" } })],
  breakpoints: materialBreakpoints,
});
```

A color does not travel from one to the other, so give both the same one. Light and dark is one switch for the whole page.

`MaterialTheme` around a part changes only the Material components in it, and `ComposeUiTheme` only those of Compose UI.

## What it costs

An app downloads the components that it uses, from either side. A page that uses both has the values of both themes in its CSS. What only one page needs is only downloaded there.

## What both share

State, `Modifier`, layout, pages, forms, and languages belong to the [framework](framework:/), and work the same in both. Dialogs, menus, and tooltips of the two stack in the order in which they were opened.
