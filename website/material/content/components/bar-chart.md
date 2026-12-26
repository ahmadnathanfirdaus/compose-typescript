---
title: Bar chart
description: Compares amounts with bars next to each other, on top of each other, or from the start to the end, with numbers on them.
components: BarChart
looks: barChart
---
Compares amounts. Everybody can compare lengths, so this is the chart to begin with.

::example bar-chart/sales

`x` gives the category of a row, and every series the `value` of it. `references` are lines to compare with, and their label can be read over the bars.

## On top of each other, or lying

::example bar-chart/kinds

- `stacked` puts the series on top of each other, and `stacked: "percent"` shows shares.
- `orientation: "horizontal"` leaves room for long names, and the chart is as high as its bars need it.
- `valueLabels` writes the numbers on the bars. Where one has no room it is left out, and the tooltip still has it.
- `barRadius` rounds the end of a bar. By default it is square.

Names that do not fit side by side are written at an angle. `xAxis: { whenNarrow: "fewer" }` leaves some out instead.

Legend, keyboard, loading, and colors are the same for [all charts](/components/charts).

## Do and do not

do: Sort the bars by their size when their order means nothing.
do: Take a [line](/components/line-chart) for more than about thirty days.
not: Cut off the axis. Bars begin at 0, or their lengths would lie.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere). What is said about `chart` counts for every kind.

::looks

## Options

::components
