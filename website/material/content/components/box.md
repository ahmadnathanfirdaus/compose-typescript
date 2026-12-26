---
title: Box
description: A plain element for a modifier: room, a background, a place. It has no look of its own.
components: Box
---
A `Box` is a `<div>`, or what `as` says. Everything it looks like comes from its `modifier`, with values of the theme.

::example box/note

## When something else fits better

| You want | Take |
|---|---|
| Children next to or below each other, with the same room between them | [Stack](/components/stack) |
| Columns that change with the width | [Grid](/components/grid) |
| Something that lies above the page | [Paper](/components/paper) |
| A largest width for the page | [Container](/components/container) |

## Two of that name

The framework has a `Box` too, which lays its children on top of each other. This one lets them follow each other, as on any page. The import decides which one you get:

```ts
import { Box as Layers } from "compose-typescript";
import { Box } from "compose-typescript/material";
```

## Do and do not

do: Take colors and corners from `Colors` and `Shape`, so dark mode and your theme count here too.
do: Say with `as` what it is, when it is more than a box: "section", "nav", "ul".
not: Put a `Box` around a component only to give it a margin. Give the component that `modifier` itself.

## Options

::components
