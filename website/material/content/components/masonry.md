---
title: Masonry
description: Things of different heights in columns, without holes between them.
components: Masonry
looks: masonry
---
A `Masonry` fills columns with things that are not equally high, such as notes or cards.

::example masonry/notes

It takes `items`, and your content draws one of them.

## The order

Things go down the first column, and then down the next one. The keyboard and screen readers go the same way.

The browser does all of it in CSS, so the columns are right in the exported HTML, before any script runs.

## Columns and room

`columns` takes one number, or one per width of the screen: `{ xs: 1, sm: 2, md: 3 }`. `spacing` counts steps of 8 px, or is any CSS length.

For pictures with a title on them, see [Image list](/components/image-list).

## Do and do not

do: Give an `itemKey` when things come and go, so each keeps its state.
do: Set one column for phones.
not: Use it where the order from left to right matters. The second thing is below the first.

## In a theme

The look belongs to what you put inside. A theme can set the columns and the room [for all of them](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
