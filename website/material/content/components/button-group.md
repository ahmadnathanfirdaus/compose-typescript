---
title: Button group
description: Actions that belong together, joined to one. The look is said once, for all of the buttons.
components: ButtonGroup
looks: buttonGroup
---
A `ButtonGroup` takes every option for the look of a [Button](/components/button) and gives it to the buttons inside. Without a `variant` they are outlined.

::example button-group/variants

## Direction and exceptions

`orientation: "vertical"` puts the buttons below each other. What a button says itself wins over the group.

::example button-group/vertical

`fullWidth` makes the group as wide as what is around it.

## When something else fits better

For a choice that stays on, take a [ToggleButtonGroup](/components/toggle-button). For the two buttons at the end of a form, a [Stack](/components/stack) with `spacing` is better, because they are no group: one goes on, and the other goes back.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to each of the buttons |
| Enter, Space | Press the button |

## Do and do not

do: Give the group a `contentDescription`. Screen readers say it before the first button.
do: Keep the words short, so the group fits on a phone.
not: Join actions that have nothing to do with each other.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
