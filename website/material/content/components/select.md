---
title: Select
description: One of a list, or several of them, in a field that opens a list. With groups, chips, and the list of the browser.
components: Select
looks: select
---
A `Select` looks like a [TextField](/components/text-field), but opens a list. The value is the `value` of the chosen option, and `""` while nothing is chosen.

::example select/one

An entry with a `label` and `options` is a group. `enabled: false` shows an option that cannot be chosen.

## Which one to take

| You have | Take |
|---|---|
| Up to about 15 choices that people know | `Select` |
| A longer list, or one from a server | [Autocomplete](/components/autocomplete) |
| Two to six choices with room to show them | [RadioGroup](/components/radio-group) |

`native: true` opens the list of the browser. On a phone it is the one that people know from everywhere else. It takes one choice only, and `optionContent` has no effect on it.

## Several

With `multiple` the value is a list, and the list stays open while people choose. The field shows the names with commas. `renderValue` draws something else, such as chips:

::example select/several

## In a form

`...form.field("table")` brings the value, the function, the error, and the name. A form that is sent has one entry for each chosen value.

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space, up, down | Open the list |
| Up, down, Home, End | Move in the list |
| Letters | Open the list and go to the option that starts with them |
| Enter, Space | Choose |
| Escape | Closes the list |

With `native: true` the keys are those of the browser.

## Do and do not

do: Sort a long list by the alphabet, or by what people take most.
do: Use `placeholder` to say what kind of answer is asked.
not: Use a list for yes or no.
not: Hide a choice that is not possible today. Switch it off, so people know it exists.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
