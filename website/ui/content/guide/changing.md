---
title: Change everything
description: From the whole app to a single icon: the theme, one kind of component, a part of a page, and one component.
components: ComposeUiTheme
---
Every component can look different without being rebuilt. Start with the theme, and go closer only where you need to.

| How far | With |
|---|---|
| The whole app | `composeUiTheme()` in `createApp` |
| One kind of component everywhere | `components` in the same place |
| A part of a page | `ComposeUiTheme()` around it |
| One component | `shape`, `textStyle`, `contentPadding`, `colors`, `parts`, `modifier` |
| Everything about it | A [component of your own](/guide/own-components), or a [Basic component](framework:/components/basic-choices) |

## The whole app

```ts
createApp({
  pages,
  theme: composeUiTheme({
    colors: { primary: "teal", background: { light: "#f4f1ea", dark: "#16130e" } },
    corners: { small: 4, medium: 8 },
    fonts: { body: "Charter, serif" },
    density: "compact",
  }),
});
```

One accent is enough. The text on it, its side, links, and chosen rows are worked out from it, and can be read with any color, yellow and black included. A color with one value counts in light and in dark mode.

You can change `colors`, `fonts`, `text`, `corners`, `space`, `shadows`, and `motion`. [Tokens](/tokens) has all the names, and [Try a theme](/theme) shows some of them at work.

> Colors that you give yourself are not checked. If you set `onPrimary` or `muted`, look at the contrast.

## One kind of component everywhere

```ts
composeUiTheme({
  components: {
    button: { shape: Shapes.full },
    card: { contentPadding: 20 },
    textField: { parts: { label: Modifier.color(Colors.muted) } },
  },
});
```

The names are those of the components with a small first letter. The page of each component lists its colors and parts.

## A part of a page

`ComposeUiTheme` takes the same options, and `mode`:

::example changing/part

Menus and dialogs that are opened inside follow it.

## One component

The same names work everywhere. A component leaves out what makes no sense for it.

| Option | What it changes |
|---|---|
| `shape` | The corners: `Shapes.none`, `4`, `Shapes.full` |
| `textStyle` | Font, size, weight |
| `contentPadding` | Space around the content |
| `colors` | Single colors: `container`, `content`, `edge`, `border`, `selected`, and others |
| `parts` | A `Modifier` for an element inside, such as `icon` or `spinner` |
| `modifier` | A `Modifier` for the outermost element |

::example changing/one

With another `container`, a key finds a text color and a side that fit. Give `content` or `edge` to choose them yourself.

The outermost element of a field holds the label, the box, and the message. So a `background()` in its `modifier` lands behind all three. For the box use `colors.container`, or `parts.field`.

## What wins

The component itself, then the `ComposeUiTheme` around it, then the theme of the app. They add up: a theme can set the corners while a button sets its color.

What you give counts in every state, so a red background stays red under the pointer. For another color there, say so:

```ts
const Red = Modifier.background("red").hover((m) => m.background("darkred"));
```

Names for screen readers and the keyboard stay the same whatever you change.

## The look of 0.1

`createApp({ pages, theme: composeUiTheme(classicLook) })` brings back its colors, corners, and text, with keys that have no side. `ComposeUiTheme(classicLook, content)` does it for a part.

## Options

::components
