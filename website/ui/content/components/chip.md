---
title: Chip
description: Small keys for filters, for things that were chosen, and for suggestions.
components: ChipGroup, FilterChip, InputChip, AssistChip, SuggestionChip
looks: chip
---
| Chip | For |
|---|---|
| `FilterChip` | On or off, such as a filter |
| `InputChip` | Something that was added and can be removed, such as a guest |
| `AssistChip` | Starts something that fits what is on the screen |
| `SuggestionChip` | Something to continue with, such as a quick reply |

::example chip/kinds

An `AssistChip` or `SuggestionChip` without `onClick` and `href` lies flat and only informs, such as "Paid".

For the main action, use a [button](/components/button). For two to five fixed choices, use a [segmented button](/components/segmented-button). With `scrollable: true` a long group stays on one line.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the group, and then out of it |
| Arrow keys, Home, End | Move in the group. With `selection: "single"` they choose too |
| Enter, Space | Press a chip |
| Delete, Backspace | Remove an `InputChip` |

## Do and do not

do: Put chips into a `ChipGroup` with a `label`, also when there are only two.
do: Say in `removeLabel` what goes away: "Remove Ayu".
not: Write whole sentences on chips.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
