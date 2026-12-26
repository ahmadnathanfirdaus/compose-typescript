---
title: Divider
description: A thin line between things, across or upright, with or without words on it.
components: Divider
looks: divider
---
A `Divider` keeps two things apart where room alone does not.

::example divider/places

## Across and upright

| You want | Say |
|---|---|
| A line from one end to the other | Nothing |
| Room at both ends | `variant: "middle"` |
| A line that begins where the text next to an avatar does | `variant: "inset"` |
| An upright line in a row | `orientation: "vertical"` and `flexItem: true` |
| Words on the line | Content: `Divider({}, () => Typography("or"))` |

Without `flexItem`, an upright line is as high as the element around it, which then needs a height.

## In a list

Directly inside of a [List](/components/list), it is an item that screen readers skip. Elsewhere it is an `<hr>`. With words on it, those are read like any other text.

`ListItem` and `ListItemButton` can draw the line themselves, with `divider: true`.

## Do and do not

do: Try more room first. Often it is enough.
not: Put a line between all rows of a short list.
not: Use words on a line as a heading. Take [Typography](/components/typography) with `as`.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
