---
title: Drawer
description: A menu at an edge of the screen: above the page on phones, next to the content on wide screens, or as a strip of icons.
components: Drawer
looks: drawer
---
A `temporary` drawer lies above the page until people choose something, press next to it, or press Escape. That is the default, and the one for phones.

::example drawer/temporary

`onDismissRequest` asks you to close it. Following a link in it asks too, so a link needs no `onClick`.

## Which variant

| `variant` | For |
|---|---|
| `temporary` | Phones, and menus that are seldom needed |
| `persistent` | Wide screens. The content gets narrower while it is open |
| `mini` | The same, and a strip with the icons stays while it is closed |
| `permanent` | Wide screens where the menu is always there |

## Next to the content

::example drawer/beside

The three that are part of the page belong into a row with the content, or into a [Scaffold](/components/scaffold). They are as high as the screen, and stay in view while the page scrolls.

`anchor` takes "start", "end", "top", and "bottom". The first two follow the reading direction. A `mini` one can only be at the start or the end.

The links are in the exported HTML in every variant. While a drawer is closed, nobody gets to them with the keyboard or a screen reader. Only the strip of a `mini` one can always be used.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes through the links. A temporary one keeps the focus |
| Escape | Closes a temporary one, and the focus goes back to the button |

## Do and do not

do: Say `aria-expanded` on the button of a drawer that is part of the page, as in the example.
do: Put a `List({ as: "div" })` with `ListItemButton` into it, with `href` for pages.
not: Use a `mini` one without icons. There is nothing to see while it is closed.
not: Hide the only way to an important page in a temporary one on a wide screen.

## Colors and parts

These names work in `colors` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
