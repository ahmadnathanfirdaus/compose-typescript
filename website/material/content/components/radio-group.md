---
title: Radio group
description: Exactly one of a few choices, with all of them in view. One name and one message for the group.
components: RadioGroup, Radio
looks: radioGroup, radio
---
A `RadioGroup` knows which `Radio` is chosen. Each `Radio` has a `value` of its own, and `""` means that nothing is chosen yet.

::example radio-group/places

## When something else fits better

| You have | Take |
|---|---|
| Two to six choices with room to show them | `RadioGroup` |
| More of them, or little room | [Select](/components/select) |
| Several that can be on together | [Checkbox](/components/checkbox) |
| A view of the page that changes at once | [ToggleButtonGroup](/components/toggle-button) |

## In a row, with a message

`row` puts the choices next to each other, and they go on in the next line when there is no room. The message belongs to the group. A single `Radio` cannot be wrong, but it can have a `helperText`.

::example radio-group/row

In a form, `...form.field("hour")` brings the value, the function, the error, and the name.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the chosen one, or to the first, and then out of the group |
| Arrow keys | Choose the next or the previous one |
| Space | Chooses the one with the focus |

## Do and do not

do: Give the group a `label`. The choices alone do not say what is asked.
do: Add "None" as a choice when that is an answer. Nobody can take a choice back.
not: Choose one in advance when people have to think about it. Many leave it as it is.
not: Use a group for yes or no. One [checkbox](/components/checkbox) is shorter.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
