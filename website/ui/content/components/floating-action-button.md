---
title: Floating action button
description: The main action of a page, above everything else in the corner.
components: FloatingActionButton, ExtendedFloatingActionButton
looks: floatingActionButton, extendedFloatingActionButton
---
The main action of a page, such as writing something new. It lies above the page, so it has a soft shadow below its side.

::example floating-action-button/write

Give it to the `floatingActionButton` slot of a [Scaffold](/components/scaffold). It then stays in the corner, above the bottom bar, and messages show above it.

`ExtendedFloatingActionButton` has words too. With `expanded: false` only the icon is left, for example while the page scrolls. Its name for screen readers stays.

With `href` both are links.

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space | Presses it |

## Do and do not

do: Use one per page, and only when most people need it.
not: Put it on a page with a form. It hides the last field on a phone.
not: Use it for "Delete" or "Settings".

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
