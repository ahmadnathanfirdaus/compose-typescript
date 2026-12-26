---
title: Radar chart
description: Compares two or three things by several qualities at once, all on the same scale, such as points out of ten.
components: RadarChart
looks: radarChart
---
Compares a few things by several qualities. All axes have the same scale.

::example radar-chart/tents

- `max` says what the outer ring stands for. Without it, that is a round number above the highest value.
- `ringShape: "circle"` draws round rings.
- Areas are empty, so no line is hidden. `parts: { area: Modifier.css({ "fill-opacity": "0.2" }) }` fills them.

Legend, keyboard, loading, and colors are the same for [all charts](/components/charts).

## Do and do not

do: Keep it to two or three things, and to between four and eight qualities.
not: Mix kilograms with prices. Turn both into points first.
not: Read the area as a sum. It depends on the order of the axes.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere). What is said about `chart` counts for every kind.

::looks

## Options

::components
