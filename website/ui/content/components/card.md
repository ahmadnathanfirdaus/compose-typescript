---
title: Card and surface
description: A plate that holds things which belong together, and the plain area below it.
components: Card, Surface
looks: card, surface
---
A `Card` lies flat and holds what belongs together. With `onClick` the whole card is a key, and with `href` it is a link. Then it stands out, so people see that it can be pressed.

::example card/variants

| `variant` | How it looks |
|---|---|
| `filled` | A plate. The default |
| `outlined` | With a line, for places where the color behind is the same |
| `elevated` | With a soft shadow, on a picture |

A `Surface` is the plain area without a column in it. Pass a theme color as `color`, and the text color follows: `Colors.primaryContainer` brings `Colors.onPrimaryContainer`.

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space | Press a card with `onClick` |
| Enter | Follows a card with `href` |

## Do and do not

do: Use a card for one thing: one product, one person, one setting with its parts.
not: Put buttons or links into a card that is a button or a link itself.
not: Put cards into cards. Use space and a [divider](/components/divider) inside.
not: Put every part of a page on a card. When everything is a plate, nothing is.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
