---
title: Transfer list
description: Two lists, to choose some things out of many: mark them in one list and move them to the other.
components: TransferList
looks: transferList
---
The value has the ids of what is in the second list, in its order. `options` has everything there is, in both lists together.

::example transfer-list/tools

`labels` names the two lists. The names are read aloud, and with `showSelectAll` they are above the lists.

## With or without a header

`showSelectAll` adds a header with a box for all, and says how many are marked. Without it, there are two more buttons in the middle, which move everything at once.

On a phone the lists are below each other, and the signs on the buttons point down and up.

## When something else fits better

It needs a lot of room. For a few choices take checkboxes in a [FormGroup](/components/form-parts#a-group), and for a long list that people search in an [Autocomplete](/components/autocomplete) with `multiple`.

## Good to know

- For objects of your own, pass `optionId` and `optionLabel`.
- An option with `enabled: false` stays where it is.
- `optionContent` draws a row, next to its box.
- In a form, spread `...form.field("tools")` into it. With a `name`, every chosen id is sent.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes from a list to the buttons, and to the other list |
| Up, down | Move in the list |
| Letters | Go to the option that starts with them |
| Space | Marks an option, or takes the mark away |
| Shift with up or down, Shift with Space | Mark all options on the way |
| Ctrl+A, on a Mac Command+A | Marks all of the list, or none |

## Do and do not

do: Name both lists by what is in them: "In the cupboard" and "In the box".
not: Use it for fewer than about ten things. A box next to each one is faster.
not: Sort the second list for people when its order means something. New things come last.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
