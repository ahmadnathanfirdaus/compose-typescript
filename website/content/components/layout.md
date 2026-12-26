---
title: Layout
description: Where things go. Rows, columns, boxes, and grids are CSS, so they are right before any script runs.
components: Column, Row, Box, Grid, StaggeredGrid, Spacer, BoxWithConstraints, Layout, SubcomposeLayout, Canvas, OnVisible, SelectionContainer, DisableSelection, Element
moved: HorizontalDivider, VerticalDivider, Divider
---
`Column`, `Row`, and `Box` do what they do in Compose. Underneath they are a flex container and a grid with one cell. That is why most layouts need no JavaScript in the browser.

## In a line

`Arrangement` spreads children along the line, and `Alignment` places them across it. A `Spacer` with a weight takes the room that is left.

::example layout/row-and-column

> A `Column` starts its children at the side, as in Compose. To let them fill the width, give them `Modifier.fillMaxWidth()`, or set `horizontalAlignment: Alignment.Stretch` on the column.

## On top of each other

::example layout/box

A `Box` grows with its children. If a tall child should scroll inside it instead, give the box a height and the child `Modifier.fillMaxHeight()` together with `verticalScroll()`.

## In columns

`minColumnWidth` makes as many columns as fit. For a fixed number per screen width, pass `columns: { base: 1, md: 2, lg: 3 }`.

::example layout/grid

`StaggeredGrid` is for cards of different heights, without holes between them:

```ts
const NOTES = ["Buy rice", "Water the fern, and the two plants behind it", "Call Ana"];
StaggeredGrid({ items: NOTES, columns: { base: 2, lg: 4 }, gap: 12, label: "Notes" }, (note) => {
  BasicText(note, { modifier: Modifier.padding(12).border(1, "#ccc") });
});
```

The cards go down the first column, then down the next, and Tab follows them. It is CSS alone, so the exported page is right already. For thousands of cards, or an order from left to right, take [LazyVerticalStaggeredGrid](/components/lists).

## Depending on the room

`BoxWithConstraints` knows its width, so it can show something else when there is little room. It costs a second composition, and exported HTML has to guess: it assumes 360 px unless you pass `initial`. Use it to show different things. To arrange the same things differently, CSS is enough: `md()`, `lg()`, or a `Grid`.

::example layout/constraints

## Your own layout

`Layout` measures its children and places them, like the composable of the same name. Exported HTML shows the children in normal order, because nothing can be measured there, so choose an order that also reads well like that.

::example layout/custom

`SubcomposeLayout` goes one step further: it composes content while measuring, for example as many chips as fit, and then "+3". Every measurement is a composition, so keep it for small things.

## Drawing

`Canvas` calls your function with a `DrawScope`. State that is read in there draws again by itself. The exported HTML has an empty canvas of the right size.

::example layout/canvas

## Any other element

When no component fits, `Element("details", { attrs, on }, content)` makes any HTML or SVG element. TypeScript knows which attributes a tag has.

## Options

::components

## In Compose UI

These were on this page in version 0.1. They have a look, so they belong to [Compose UI](ui:/) now.

::moved
