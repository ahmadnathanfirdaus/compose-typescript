---
title: Checkbox
description: Yes or no for something that is sent later, and a box that stands for a group.
components: Checkbox, TriStateCheckbox
looks: checkbox
---
A `Checkbox` is for something that counts when a form is sent. A `TriStateCheckbox` stands for a group, and shows a dash when only some of it is on.

::example checkbox/group

For something that takes effect at once, use a [switch](/components/switch). For exactly one of several, use a [radio group](/components/radio-group).

## States

::example checkbox/states

Pass `error: null` while nothing is wrong. A box that never had the option has no room for the message.

## Keyboard

| Key | What it does |
|---|---|
| Space | Turns it on or off |

## Do and do not

do: Write the label as something people agree to: "Write to me every week".
not: Use "Do not" in a label. Turning a "no" on is hard to understand.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
