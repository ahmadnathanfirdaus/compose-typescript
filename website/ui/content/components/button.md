---
title: Button
description: A key that does something, a link that looks like one, and a key with only an icon.
components: Button, LinkButton, IconButton
looks: button, iconButton
---
`Button` does something on this page. `LinkButton` goes to another one, and is a real link that can be opened in a new tab. `IconButton` shows only an icon.

::example button/variants

## Which look

| Look | For |
|---|---|
| `filled` | The one thing most people came to do. Once per screen |
| `tonal` | The next important thing |
| `outlined` | Everything else |
| `elevated` | On a picture or a map, where nobody knows the color below |
| `text` | The least important, such as "Cancel". It has no height |

Something else fits better for a choice that stays on: use a [toggle button](/components/toggle-button) or a [switch](/components/switch). For a link inside a text, use [Link](framework:/components/links).

## States

::example button/states

While it is `loading`, a button stays down, keeps its width and the focus, and ignores presses. Nothing is sent twice. `loadingLabel` is read aloud.

::example button/loading

Pass `loading: false` before and after, rather than leaving it out.

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space | Presses the button |
| Enter | Follows a `LinkButton` |

## Do and do not

do: Say what happens: "Delete the photo", not "OK".
do: Give an `IconButton` a `contentDescription`. TypeScript asks for it.
not: Put two filled buttons next to each other. Nobody knows which one is meant.
not: Use a button to go to another page. People cannot open it in a new tab.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
