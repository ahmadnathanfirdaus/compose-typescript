---
title: Drag, swipe, pull
description: Gestures that also work with a mouse and from the keyboard.
components: PullToRefreshBox, SwipeToDismissBox, ReorderableColumn, ReorderableRow, ReorderableGrid
---
Every gesture here has another way for people who cannot make it. For pulling it is a button, which `button: "always"` keeps in view. That is why the components ask for so many words: they are read aloud, or they name a button that appears with the Tab key.

## Pull

::example gestures/pull

## Swipe

Press Tab to see the button that does the same. Take the item out of your list in `onDismiss`, and offer a way back, for example a snackbar with "Undo".

::example gestures/swipe

## Put in order

Drag the handle, or focus it and press Space, the arrow keys, and Space again. `onMove` runs once, when the item is let go.

::example gestures/reorder

Every item has to be on the page, so this does not work inside a lazy list. `rememberReorderGroup()` lets items move between lists.

## Drag something somewhere

`dragAndDropSource()` and `dragAndDropTarget()` are modifiers. The kind, made once with `dragKind()`, gives the data a type on both sides. A target can also accept `DroppedFiles`, `DroppedLinks`, and `DroppedText` from other windows.

::example gestures/drop

## Options

::components
