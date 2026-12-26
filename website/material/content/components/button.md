---
title: Button
description: Does something when it is pressed, or goes to another page. In three variants, with words, an icon, or both.
components: Button, IconButton
looks: button, iconButton
---
`Button` has words, and `IconButton` only an icon. With `href` both are real links, which work before any script runs and can be opened in a new tab.

::example button/variants

## Which variant

| Variant | For |
|---|---|
| `contained` | The one thing most people came to do. Once per screen |
| `outlined` | The next important thing |
| `text`, the default | Everything else, such as the buttons of a dialog or a card |

Something else fits better for a choice that stays on, such as a switch or a toggle button. A link in the middle of a text is a [Link](/components/typography#a-paragraph-with-links).

## Colors and sizes

`color` takes a color of the theme, and "inherit" that of the text around it, for a button in an app bar.

::example button/colors

Capital letters come from the theme. `groups: { textTransform: { button: "none" } }` shows the words [as they are written](/guide/theme#text).

## While it works

With `loading` a button keeps its width and the focus, and ignores presses. Nothing is sent twice. `loadingLabel` is read aloud.

::example button/loading

Pass `loading: false` before and after, rather than leaving it out.

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space | Presses the button |
| Enter | Follows it, when it has an `href` |

## Do and do not

do: Say what happens: "Delete the photo", not "OK".
do: Give an `IconButton` a `contentDescription`. TypeScript asks for it.
not: Put two contained buttons next to each other. Nobody knows which one is meant.
not: Give a button to another page an `onClick`. With `href`, people can open it in a new tab.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
