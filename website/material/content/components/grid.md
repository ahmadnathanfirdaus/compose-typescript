---
title: Grid
description: Rows of twelve columns that change with the width of the screen, for the large parts of a page.
components: Grid
looks: grid
---
A `Grid` with `container: true` holds items, and each item says how many of the twelve columns it takes. `{ xs: 12, sm: 8 }` is all of them on a phone and eight from `sm` up.

::example grid/page

## Sizes

| `size` | How wide |
|---|---|
| A number | That many columns |
| `"grow"` | The room that is left. Several of them share it |
| `"auto"` | As wide as its content |
| None | As wide as its content, and it can get narrower |

A value counts from its width up, until another one follows. The widths are those of your app: 600, 900, 1200, and 1536 px with `breakpoints: materialBreakpoints`, as in [Getting started](/guide/getting-started#the-app).

`offset` leaves columns free before an item, and `offset: "auto"` all the room there is.

## Grids in grids

An item can be a container too. `columns` changes how many columns there are.

::example grid/nested

`spacing` counts steps of 8 px. `rowSpacing` and `columnSpacing` say it for one direction.

## When something else fits better

For cards of the same width, as many as fit, `Grid` of the framework is shorter: it takes `minColumnWidth` and no sizes. For one row, take a [Stack](/components/stack).

## Do and do not

do: Begin with `xs`. A phone gets that size, and wider screens add to it.
do: Keep the order of the items the order in which they are read.
not: Give an item a margin of its own. `spacing` keeps them apart, and the numbers still fit.

## In a theme

The options below work for all of them at once, with `components` in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
