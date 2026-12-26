---
title: Gauge
description: One value on a scale as a ring, such as how full a disk is. Screen readers get it as a meter.
components: Gauge
looks: gauge
---
One value between `min` and `max`. Screen readers get it as a meter.

::example gauge/disk

- `valueText` is the value in words. It stands in the middle and is read aloud.
- `center` draws something else in the middle.
- `startAngle: 0, endAngle: 360` makes a whole ring.

For something that is still going on, take [progress](/components/progress).

## Do and do not

do: Say in words when a value is too high, and not only with a color.
not: Use a gauge for a number without a limit. Write the number.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
