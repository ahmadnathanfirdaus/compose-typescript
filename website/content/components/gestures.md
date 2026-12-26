---
title: Drag and reorder
description: Moving things with a finger, a mouse, or the keyboard, within a list and between windows.
components: ReorderableColumn, ReorderableRow, ReorderableGrid
moved: PullToRefreshBox, SwipeToDismissBox
---
Every gesture here has another way for people who cannot make it. That is why the components ask for so many words: they are read aloud while somebody moves a thing with the keyboard.

## Put in order

Drag the handle, or focus it and press Space, the arrow keys, and Space again. `onMove` runs once, when the item is let go.

::example gestures/reorder

Every item has to be on the page, so this does not work inside a lazy list. `rememberReorderGroup()` lets items move between lists.

## Drag something somewhere

`dragAndDropSource()` and `dragAndDropTarget()` are modifiers. The kind, made once with `dragKind()`, gives the data a type on both sides. A target can also accept `DroppedFiles`, `DroppedLinks`, and `DroppedText` from other windows.

::example gestures/drop

## Options

::components

## In Compose UI

These were on this page in version 0.1. They have a look, so they belong to [Compose UI](ui:/) now.

::moved
