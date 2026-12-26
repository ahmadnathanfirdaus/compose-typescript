---
title: Checkbox
description: Yes or no for something that is sent later, one of several that can all be on, and a box that stands for a group.
components: Checkbox
looks: checkbox
---
A `Checkbox` is on or off. It is for something that counts when a form is sent. For something that takes effect at once there is the [Switch](/components/switch), and for exactly one of several the [RadioGroup](/components/radio-group).

::example checkbox/states

## A message below it

`error` marks the box as wrong and says why. `helperText` stays below it while nothing is wrong.

Pass `error: null` while all is well, and do not leave it out. The box then stays the same element when the first mistake comes, and keeps the focus. `form.field("agreed")` does that by itself.

## A box for a group

`indeterminate` shows a dash: some of the group are on, but not all. It is only a look. What a press does is up to you, because `onCheckedChange` gets the opposite of `checked`.

::example checkbox/partly

Several boxes with one name and one message belong in a [FormGroup](/components/form-parts#a-group).

## Keyboard

| Key | What it does |
|---|---|
| Space | Turns it on or off |

## Do and do not

do: Write the label as something people agree to: "Write to me before the next repair day".
do: Give a box without a `label` a `contentDescription`, for example in a table.
not: Use "Do not" in a label. Turning a "no" on is hard to understand.
not: Turn a box on in advance when it asks for a consent.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
