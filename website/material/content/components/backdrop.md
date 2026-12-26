---
title: Backdrop
description: A shade over the whole page while something is on its way that people have to wait for.
components: Backdrop
looks: backdrop
---
A `Backdrop` lies over the page and keeps presses away from it. Its content is in the middle.

::example backdrop/saving

It is above app bars and drawers, as long as nothing around it is a layer of its own, such as an element with `isolation` or a `transform`. The box around this example is one, so the bars of this page stay free. In an app, put the backdrop into the layout.

`onClick` runs for a press anywhere on it, and for Escape. `invisible` leaves out the shade, and still keeps presses away.

## What it does not do

It covers the page only for the eyes and the pointer. The keyboard and screen readers still reach what is below. For something that people have to read or answer, take a [Dialog](/components/dialog). It keeps the focus inside and brings its own shade.

Often no shade is needed: a [Button](/components/button) with `loading` ignores presses, and the rest of the page stays usable.

## Keyboard

| Key | What it does |
|---|---|
| Escape | Calls `onClick` |

## Do and do not

do: Put a `CircularProgress` into it, and say in its `contentDescription` what is going on.
do: Take it away when the work fails as well.
not: Use it while a page loads. A [Skeleton](/components/skeleton) shows what is coming.
not: Cover the page for something that people do not have to wait for.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
