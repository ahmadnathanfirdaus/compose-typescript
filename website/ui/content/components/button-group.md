---
title: Button group and split button
description: Buttons that belong together, and a button with an arrow for its variations.
components: ButtonGroup, SplitButton
looks: splitButton
---
A `ButtonGroup` holds buttons that belong together. With `connected: true` they almost touch, and read as one control. A `SplitButton` is one action with a menu for its variations.

::example button-group/groups

Buttons in a group wrap to a new line when there is no room, unless they are connected.

For choices that stay on, use a [segmented button](/components/segmented-button). When no action is more usual than the others, use one button with a [menu](/components/menu).

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes from one button to the next, also to the arrow of a split button |
| Enter, Space | Press the button, or open the menu from the arrow |
| Arrow keys | Move in the open menu |
| Escape | Closes the menu, and the focus goes back |

## Do and do not

do: Put the action that people use most on the split button itself.
do: Name the arrow with `menuLabel`, such as "More ways to send".
not: Hide something in the menu that has nothing to do with the button.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
