---
title: Line and area chart
description: Shows how something changes over days, times, or numbers, as lines or with the area below them.
components: LineChart, AreaChart
looks: lineChart, areaChart
---
Shows how something changes. Days and times are texts such as `"2026-12-26"`, and keep their real distance.

::example line-chart/visitors

- A `value` of `null` is a gap, and the line does not go through it.
- `points: "all"` marks every value, with a shape of its own for each series.
- `curve: "monotone"` is smooth, and never goes higher or lower than your values.

## Areas

::example line-chart/energy

An `AreaChart` takes the same options. With `stacked` it shows how a whole is made up over time.

## Do and do not

do: Keep it to about four lines, and hide the others at first with `rememberChartState({ initiallyHidden })`.
do: Take [bars](/components/bar-chart) for categories that do not follow each other.
not: Put areas on top of each other without `stacked`, when one would hide the other.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere). What is said about `chart` counts for every kind.

::looks

## Options

::components
