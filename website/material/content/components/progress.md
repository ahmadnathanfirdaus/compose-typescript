---
title: Progress
description: A circle or a line that says that something is going on, or how far it is.
components: CircularProgress, LinearProgress
looks: circularProgress, linearProgress
---
Without a `value`, both only say that something is going on.

::example progress/unknown

| Take | For |
|---|---|
| `CircularProgress` | One thing, or the middle of an empty area |
| `LinearProgress` | A whole page or a card, at its upper edge |
| [Button](/components/button) with `loading` | Something that a button began |
| [Skeleton](/components/skeleton) | Something whose shape is known already |

## How far it is

With a `value` they show how far it is, from 0 to 100, or up to `max`.

::example progress/known

`valueText` is read in place of the number. `valueBuffer` shows how much is there already, like the part of a film that is loaded.

`enableTrackSlot` draws a pale ring behind a circle, so people see how much is left.

## What screen readers say

`contentDescription` is required and says what is going on. The value is read when people come to it, and not each time it changes. When something is done, say it, for example in a [Snackbar](/components/snackbar).

People who asked for less motion see a part of the circle or the line that stands still.

## Do and do not

do: Show how far it is as soon as you know. It makes waiting easier.
do: Wait for a moment before you show it. Many things are done sooner.
not: Go backwards. It looks as if something was lost.
not: Show several circles at the same time. One for the whole area is enough.

## Colors and parts

These names work in `colors` and `parts` of each component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
