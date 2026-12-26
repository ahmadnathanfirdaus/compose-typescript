---
title: Number stepper
description: A number that changes by a few steps, such as guests, with a button on either side.
components: NumberStepper
looks: numberStepper
---
A number that people change by a few steps: guests, pieces, minutes.

::example number-stepper/guests

For a price or a year, use a [text field](/components/text-field). For a rough value, use a [slider](/components/slider).

- Holding a button goes on, faster and faster.
- The number can be typed. It follows the language of the page: "1,5" in Indonesian. Forms always get a point.
- What is typed outside of `min` and `max` is corrected when the field is left.

## Keyboard

| Key | What it does |
|---|---|
| Up, down | One step |
| Page Up, Page Down, or Shift with up and down | Ten steps, or `largeStep` |
| Home, End | `min` and `max`, when there are any |

## Do and do not

do: Name the buttons: `decreaseLabel: "Fewer guests"`.
do: Set `min` and `max`. The button at the end is then switched off.
not: Use it for numbers above about 50. Nobody presses that often.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
