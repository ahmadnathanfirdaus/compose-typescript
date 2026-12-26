---
title: Tooltip
description: A few words about a button or an icon, next to the pointer or with the focus of the keyboard.
components: Tooltip
looks: tooltip
---
A `Tooltip` goes around one element and shows a few words about it.

::example tooltip/icons

It shows when the pointer rests on the element, when the element gets the focus of the keyboard, and after a long press. A button that is switched off gets no pointer, so put a `Box` around it.

People on phones rarely find a tooltip. Whatever they need has to be on the page as well.

## Where it is

`placement` is the side, with "-start" or "-end" for the edge that lines up. "start" and "end" follow the reading direction. Where there is no room, it goes to the other side.

::example tooltip/sides

`tooltip` draws something else than the words of `title`. For one with buttons or links in it, add a `contentDescription`, and people can reach them with Tab.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Shows the tooltip of the element that gets the focus |
| Escape | Hides it |

## Do and do not

do: Put one on every `IconButton`. The button still needs its `contentDescription`.
not: Repeat the words that are on a button already.
not: Put one on a text that cannot have the focus. Nobody can open it with the keyboard.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
