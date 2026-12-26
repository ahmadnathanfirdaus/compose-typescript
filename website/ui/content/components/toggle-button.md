---
title: Toggle button
description: A key that stays down while something is on, with words or with an icon.
components: ToggleButton, IconToggleButton
looks: toggleButton, iconToggleButton
---
A `ToggleButton` stays down while it is on, and takes the tint of the accent. `IconToggleButton` does the same with an icon.

::example toggle-button/toggles

Use it for something about one thing on the page: follow a person, save a post. For a setting, use a [switch](/components/switch). For one of several, use a [segmented button](/components/segmented-button).

`checkedVariant` is the look while it is on, and `variant` the one while it is off.

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space | Turns it on or off |

## Do and do not

do: Keep the words the same in both states. Screen readers say whether it is pressed.
do: Show a filled icon while it is on, if there is one.
not: Change "Follow" to "Following". Then a screen reader says "Following, pressed".

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
