---
title: Stepper
description: Where people are in something that takes several steps, such as an order.
components: Stepper
looks: stepper
---
Where people are in something with several steps, and a way back to the ones that are done.

::example stepper/order

For things that already happened, use a [timeline](/components/timeline).

- `navigation` says which steps can be pressed: `"back"` for the ones before, `"free"` for all, or `"none"`. Without `onStepClick` nothing can be pressed.
- `status: "error"` marks a step that needs correcting.
- `optional: true` says so below the name.
- `orientation: "vertical"` draws the content below the open step. It slides open while the one before closes, unless `animationSpec` is `null`.
- Where the names have no room, only the marks and "Step 2 of 4" are left.

`current` is the place of the open step, from 0. The number of steps means that everything is done.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the steps that can be pressed |
| Enter, Space | Open the step |

## Do and do not

do: Keep what was typed when people go back.
do: Use two to six steps.
not: Use steps for a form that fits on one page.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
