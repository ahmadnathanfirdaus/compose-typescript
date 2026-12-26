---
title: Popover
description: A sheet of paper next to an element, above everything else, for a few controls or a short explanation.
components: Popover
looks: popover
---
Paper with any content next to a button. Put both into a `Box`, and it belongs to that place. The page stays usable, and a press outside closes it.

::example popover/filter

For things to do, take a [Menu](/components/menu). For one line about a button, take a [Tooltip](/components/tooltip). For something that has to be answered, take a [Dialog](/components/dialog).

## Where it goes

`placement` is a side, with "-start" or "-end" for the edges that line up: "bottom-start" by default, "right", "top-end". When there is no room it goes to the other side. `gap` is the room in between, in px.

`anchor` takes another element, or a point `{ x, y }` in the window.

`focus: "none"` is for one that only informs: the focus stays where it is. Otherwise it goes into the popover, and back when that closes.

## Without paper

Something at the same place, but with no look and no animation, is `BasicPopup` of the [framework](framework:/components/basic-overlays#basicpopup). Take it for a design of your own.

## Keyboard

| Key | What it does |
|---|---|
| Escape | Closes it, and the focus goes back |
| Tab | Goes through what is in it |

## Do and do not

do: Give it a `contentDescription` that says what it is for, such as "Filter".
do: Give the button `aria-haspopup="dialog"` and `aria-expanded`.
not: Put a long form into it. A press outside closes it, and what was typed may be gone.

## Colors and parts

These names work in `colors` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
