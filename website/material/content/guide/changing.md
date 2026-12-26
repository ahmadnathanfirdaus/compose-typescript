---
title: Change a component
description: From one kind of component in the whole app to a single icon, with the same few names everywhere.
---
Begin with the [theme](/guide/theme), and go closer only where you need to.

| How far | With |
|---|---|
| One kind of component everywhere | `components` in `materialTheme()` |
| One kind of component in a part of a page | `components` in `MaterialTheme()` around it |
| One component | `shape`, `textStyle`, `contentPadding`, `colors`, `parts`, `modifier` |
| Everything about it | A [Basic component](framework:/components/basic-choices) with a look of your own |

## One component

| Option | What it changes |
|---|---|
| `shape` | The corners: `0`, `16`, `"50%"` |
| `textStyle` | Font, size, weight |
| `contentPadding` | Space around the content |
| `colors` | Single colors: `container`, `content`, `border`, and others |
| `parts` | A `Modifier` for an element inside, such as `startIcon` |
| `modifier` | A `Modifier` for the outermost element |

::example changing/one

With another `container`, a component finds a text color and a darker tone for the pointer by itself. Give `content` to choose the text yourself.

The page of each component lists its colors and parts. A component leaves out what makes no sense for it.

## One kind everywhere

```ts
materialTheme({
  components: {
    button: { variant: "contained", disableElevation: true, shape: 20 },
    textField: { variant: "filled", size: "small" },
    chip: { colors: { container: Colors.grey200 } },
  },
});
```

The names are those of the components with a small first letter. Next to the look you can set options here, such as `variant` and `size`. They count wherever a component does not say something else.

## What wins

The component itself, then the `MaterialTheme` around it, then the theme of the app. They add up: a theme can set the corners while a button sets its color. Within one component, `modifier` wins over `colors` and `shape`.

What you give counts in every state, so a red background stays red under the pointer. For another color there, say so:

```ts
const Red = Modifier.background("red").hover((m) => m.background("darkred"));
```

Names for screen readers and the keyboard stay the same whatever you change.

## A component of your own

Take the colors and distances from the theme, and it follows light, dark, and every change:

```ts
const Note = (text: string) => {
  Paper({ variant: "outlined", contentPadding: spacing(2) }, () => {
    Typography(text, { variant: "body2", color: "textSecondary" });
  });
};
```
