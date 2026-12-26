---
title: Skeleton
description: Gray shapes as large as what is on its way, so nothing jumps when it arrives.
components: Skeleton
looks: skeleton
---
A `Skeleton` keeps the place of something that is on its way.

::example skeleton/card

## Shapes and sizes

| `variant` | For |
|---|---|
| "text", the default | A line of text. It is as high as the text around it |
| "circular" | An avatar |
| "rectangular" | A picture |
| "rounded" | A card or a button |

::example skeleton/shapes

Put it into the `Typography` that the text will have, and it gets the right height. `width` and `height` are for everything else. With content, it is as large as that content, which nobody sees or hears.

`animation` is "pulse", "wave", or false. Nothing moves for people who asked for less motion.

## What screen readers say

Nothing: they skip these shapes. Say once for the whole part of the page that it is loading, with `aria-busy` as in the first example, or with a text.

## Do and do not

do: Copy the sizes of the real thing, line by line.
not: Show more rows than usually arrive.
not: Use it for something that a button began. The [Button](/components/button) has `loading`.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
