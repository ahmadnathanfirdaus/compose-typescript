---
title: Bottom sheet
description: A sheet from the bottom of the screen that can be dragged, above the page or as a part of it.
components: ModalBottomSheet, BottomSheetScaffold
looks: modalBottomSheet, bottomSheetScaffold
---
`ModalBottomSheet` slides up above the page. Dragging it up opens it fully, and dragging it down closes it. You can open one in the examples of the [dialog](/components/dialog).

`BottomSheetScaffold` has a sheet that never leaves, such as the results below a map. The page stays usable next to it.

::example bottom-sheet/stops

- A tall sheet first opens to half of the screen. `skipPartiallyExpanded` changes that.
- `onWideScreens: "dialog"` makes it a dialog in the middle from 768 px on.
- `dragHandleLabel` names the handle for people who use the keyboard.
- `modifier` is for the whole sheet, and `contentPadding` for the room around its content. `shape` sets the upper corners.

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space on the handle | Make the sheet larger or smaller |
| Tab | Stays inside a modal sheet |
| Escape | Closes a modal sheet |

## Do and do not

do: Use it on phones for choices that need more room than a [menu](/components/menu).
not: Put a long form into it. The keyboard of the phone takes half of the room.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
