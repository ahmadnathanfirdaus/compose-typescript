---
title: Modal
description: Anything in the middle of the screen, above a shade, such as a photo. It has no look of its own and keeps the focus.
components: Modal
looks: modal
---
Puts anything above the page, with a shade behind it. It has no paper, no corners, and no room inside, so it is for a photo, a video, or a design of your own.

::example modal/photo

For something to decide or to fill in, take a [Dialog](/components/dialog). It has a title, a text, and a row of buttons.

## What it takes care of

- The keyboard and screen readers stay in it, and the page behind does not scroll.
- When it closes, the focus goes back to where it was.
- It lies in the top layer of the browser, so no `z-index` is needed.

## How it closes

Escape and a press on the shade call `onDismissRequest`. Set `open` to false there. With `closeOnBack`, the back button of a phone does it too.

`dismissible: false` ignores all of them, such as while something is being saved. `dismissOnClickOutside: false` only ignores presses on the shade.

`hideBackdrop` leaves the shade out. The page still cannot be used. For a page that stays usable, take a [Popover](/components/popover).

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes through what is in it, and never out of it |
| Escape | Closes it |

## Do and do not

do: Put a button into it that closes it. Not everybody knows Escape.
do: Say in `contentDescription` what it shows.
not: Open one by itself when the page loads.

## Colors and parts

These names work in `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
