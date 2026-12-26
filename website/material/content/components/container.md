---
title: Container
description: The middle of a page: room at both sides, and a largest width that text can be read in.
components: Container
looks: container
---
Put the content of a page into one `Container`. It is as wide as the screen, up to `maxWidth`, and stays in the middle.

::example container/widths

## How wide

| `maxWidth` | Up to |
|---|---|
| `"xs"` | 444 px |
| `"sm"` | 600 px |
| `"md"` | 900 px |
| `"lg"`, the default | 1200 px |
| `"xl"` | 1536 px |
| `false` | It never stops growing |
| `"70ch"` | Any CSS width |

`fixed` is only as wide as the last of these widths that the screen has reached, so there are a few layouts to design for and nothing in between.

At the left and right it keeps 16 px free, and 24 px from `sm` up. `disableGutters` takes that away, for a picture that goes to the edge.

## In the layout

```ts
const SiteLayout = (page: Content) => {
  CssBaseline();
  Container({ as: "main", maxWidth: "md", modifier: Modifier.padding({ vertical: 40 }) }, page);
};
```

## Do and do not

do: Use "sm" or "md" for pages with text. Long lines are hard to read.
do: Give the one around the page `as: "main"`.
not: Put a `Container` into another one. The room at the sides would count twice.

## In a theme

The options below work for all of them at once, with `components` in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
