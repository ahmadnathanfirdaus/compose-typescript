---
title: Scatter chart
description: Shows whether two numbers belong together, as points or as bubbles whose size is a third number.
components: ScatterChart
looks: scatterChart
---
Shows whether two numbers belong together. The pointer only has to be near a point.

::example scatter-chart/rentals

- Every series has rows of its own, and a `symbol` of its own, so nobody has to tell colors apart.
- `label` names a point in the tooltip and for screen readers.
- `size` makes bubbles: twice the number has twice the area.

Legend, keyboard, loading, and colors are the same for [all charts](/components/charts).

## Do and do not

do: Give both axes a title. Two numbers without a name say nothing.
not: Draw thousands of points on top of each other. Show the sum per group instead.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere). What is said about `chart` counts for every kind.

::looks

## Options

::components
