---
title: Number field
description: A number with two buttons that change it step by step. It can be typed, too, the way the language of the page writes it.
components: NumberField
looks: numberField
---
The value of a `NumberField` is a number, not a text. While something is typed that is no number, `value` stays at the last one.

::example number-field/both

## Where the buttons are

| `buttons` | For |
|---|---|
| `"end"`, the default | Next to other fields. It looks the same as a [TextField](/components/text-field) |
| `"sides"` | Small numbers that people change with a finger, such as how many guests |

A button that is held goes on by itself. At `min` and `max` it stops.

## Steps and languages

- `step` is one press, and `largeStep` is Page Up and Page Down. Without it they go ten steps.
- The decimal sign follows the language of the page. `locale: "id"` writes 2,5.
- `valueText` is what screen readers say in place of the number: "3 things".
- `increaseLabel` and `decreaseLabel` name the buttons. A theme can say them for a whole app in another language.

## Keyboard

| Key | What it does |
|---|---|
| Up, down | One step |
| Page Up, Page Down, or Shift with an arrow | Ten steps, or `largeStep` |
| Home, End | Go to `min` and `max`, when there are any |
| Enter | Takes what was typed |

Tab stops at the number only, because the arrow keys do what the buttons do.

## Do and do not

do: Give a unit in `endAdornment`, or in the `label`.
do: Set `min` and `max`. The buttons then stop at the right place.
not: Use it for a year, a phone number, or a postal code. Nobody wants to go up from there.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
