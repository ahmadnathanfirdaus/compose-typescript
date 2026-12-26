---
title: Slider
description: A rough value on a scale, or a range with two ends.
components: Slider, VerticalSlider, RangeSlider
looks: slider, rangeSlider
---
For values where the exact number does not matter much, such as the volume. `RangeSlider` has two ends.

::example slider/sliders

For an exact number, use a [text field](/components/text-field) or a [number stepper](/components/number-stepper).

- `valueText` is shown and read aloud in place of the bare number.
- `showSteps` draws a mark for every step, up to 50 of them. `marks: [0, 50, 100]` puts them where you want.
- `onValueChangeFinished` runs once, when the thumb is let go. Use it for work that is too heavy for every step, such as asking a server.
- `minDistance` keeps the two ends of a range apart.
- `shape` belongs to the thumb.

## Keyboard

| Key | What it does |
|---|---|
| Arrow keys | One step |
| Page Up, Page Down | A larger step |
| Home, End | The start and the end |
| Tab | Goes from one end of a range to the other |

## Do and do not

do: Write the unit into `valueText`: "Rp 200.000", "40%".
not: Ask for a birthday or a price with a slider. Hitting an exact value is hard with a finger.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
