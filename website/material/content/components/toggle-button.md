---
title: Toggle button
description: A button that stays pressed: a view, a filter, bold text. Alone, or joined with others.
components: ToggleButton, ToggleButtonGroup
looks: toggleButton, toggleButtonGroup
---
A `ToggleButtonGroup` joins some buttons and knows which of them are on. Its `contentDescription` says what is chosen.

::example toggle-button/one

## How many can be on

| Options | The value |
|---|---|
| None | A list. Any number can be on |
| `exclusive: true` | One `value`, or `null` when none is on |
| `exclusive: true, required: true` | One `value`. One is always on |

::example toggle-button/several

A `ToggleButton` on its own has `checked` and `onCheckedChange`.

`size`, `color`, and `fullWidth` of the group count for all of its buttons. `orientation: "vertical"` puts them below each other.

## When something else fits better

In a form, a [RadioGroup](/components/radio-group) has a message and is easier to read. For a setting, take a [Switch](/components/switch). For actions that do not stay on, take a [ButtonGroup](/components/button-group).

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the group, and then out of it |
| Arrow keys | Move between the buttons. With `required` they also choose |
| Enter, Space | Press the button |

## Do and do not

do: Give a button with only an icon a `contentDescription`.
do: Keep the words the same in both states. Screen readers say whether it is pressed.
not: Let a button of the group do something. Printing is no state.
not: Put more than about five into one group. On a phone there is no room for them.

## Colors and parts

These names work in `colors` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
