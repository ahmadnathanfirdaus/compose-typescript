---
title: Pie chart
description: Shows the parts of a whole as a pie or a ring, with shares on the slices and the sum in the middle.
components: PieChart
looks: pieChart
---
Shows the parts of a whole. With `innerRadius` it is a ring, and `center` stands in the middle of it.

::example pie-chart/members

- `valueLabels` writes the share on every slice that has room for it. A function writes something else.
- `startAngle: -90, endAngle: 90` makes half a circle.
- A slice that is hidden in the legend no longer counts, and the others share its place.

Legend, keyboard, loading, and colors are the same for [all charts](/components/charts).

## Do and do not

do: Put the largest slice first, and small ones together as "Other".
not: Show more than about five parts. A [bar chart](/components/bar-chart) says it better.
not: Compare two pies. People cannot compare angles in two places.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere). What is said about `chart` counts for every kind.

::looks

## Options

::components
