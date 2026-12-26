---
title: Image list
description: Pictures in columns, of one size or of several, with a title over them or below.
components: ImageList, ImageListItem, ImageListItemBar
looks: imageList, imageListItem, imageListItemBar
---
An `ImageList` puts pictures into columns. An `ImageListItemBar` writes on them.

::example image-list/things

`cols` takes one number, or one per width of the screen. `gap` is the room between the pictures.

## Pictures of several sizes

| `variant` | What it does |
|---|---|
| "standard" | All places have the same size |
| "quilted" | A picture can cover several places, with `cols` and `rows` of its item. Set `rowHeight` |
| "woven" | Every second picture is lower |
| "masonry" | Pictures are as high as they are, down one column after the other |

::example image-list/quilt

Where a place has another shape than its picture, the picture fills it, and what sticks out is cut off.

For things that are no pictures, take a [Masonry](/components/masonry).

## The bar

It lies over the lower edge. `position` moves it to the "top", or "below" the picture. `actionIcon` is the place for a button, and `actionPosition` puts that at the start.

## Do and do not

do: Say what is in each picture with its `contentDescription`. Pass `""` when the bar says it already.
do: Give the whole list a `contentDescription`.
not: Show four columns with bars on a phone. Use `cols: { xs: 2, md: 4 }`.
not: Rely on a long title. The bar cuts it off after one line.

## Colors and parts

These names work in `colors` and `parts` of each component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
