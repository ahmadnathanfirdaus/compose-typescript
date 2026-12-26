---
title: Stack
description: Children in a row or below each other, with the same room between all of them.
components: Stack
looks: stack
---
A `Stack` puts its children below each other, or next to each other with `direction: "row"`. `spacing` counts steps of 8 px.

::example stack/direction

## With the width of the screen

`direction`, `spacing`, `justifyContent`, and `alignItems` take one value, or one for each width: `{ xs: "column", sm: "row" }`. That is plain CSS, so it is right in the exported HTML before any script runs.

`wrap: true` goes on in the next line when there is no room.

## Along and across

| Option | In a row | In a column |
|---|---|---|
| `justifyContent` | Left to right | Top to bottom |
| `alignItems` | Top to bottom | Left to right |

Without `alignItems` the children are stretched. So a button in a column is as wide as the column, until you say `alignItems: "flex-start"`.

`Modifier.weight(1)` on a child gives it the room that is left.

## Row and Column

`Row` and `Column` of the framework do the same with the names of Jetpack Compose. Take what you like better. `Stack` can change its direction with the width.

## Do and do not

do: Use `spacing` in place of margins on the children. Then nothing is left over at the end.
do: Say `as: "nav"` or `as: "ul"` when it is one.
not: Build columns that have to line up over several rows with it. That is a [Grid](/components/grid).

## In a theme

The options below work for all of them at once, with `components` in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
