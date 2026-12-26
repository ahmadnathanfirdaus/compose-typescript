---
title: Progress
description: How far something is, a veil over what is busy, and the line while a page loads.
components: LinearProgressIndicator, CircularProgressIndicator, LoadingOverlay, NavigationProgress
looks: linearProgressIndicator, circularProgressIndicator, loadingOverlay, navigationProgress
---
Pass `progress` when you know how far it is. Without it, the indicator shows work of unknown length.

::example progress/waiting

`valueText` is read in place of the percentage: "3 of 5 files".

| You wait for | Take |
|---|---|
| Something that was pressed | `loading` of a [button](/components/button) |
| Content of which you know the shape | A [skeleton](/components/skeleton) |
| Something that must not be used meanwhile | `LoadingOverlay` |
| The next page | `NavigationProgress`, once in the layout of the app |

## A veil

`LoadingOverlay` blocks what is below it right away, so nothing can be pressed twice. The spinner follows after 300 ms, and only when it is still needed. It then stays for at least half a second, so it does not flash. `rememberDelayedVisible(isBusy)` gives the same timing to an indicator of your own.

::example progress/overlay

## Do and do not

do: Say what is going on in the `label`. Screen readers read it.
do: Show how far it is, as soon as it takes more than a few seconds.
not: Show a spinner for something that is done at once.
not: Block the whole page when only a part of it is busy.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
