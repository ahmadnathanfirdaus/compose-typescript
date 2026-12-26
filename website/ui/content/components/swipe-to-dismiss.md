---
title: Swipe to dismiss
description: A row that is swiped to the side to delete it or to do something else with it.
components: SwipeToDismissBox
looks: swipeToDismissBox
---
A row that people swipe to the side. What lies behind it shows what will happen.

::example swipe-to-dismiss/tasks

Press Tab in the example to see the button that does the same.

- `startToEnd` and `endToStart` are the two directions. In a language that is written from right to left they change sides.
- `removes: false` is for actions that keep the row, such as marking it as read. It then goes back to its place.
- Take the item out of your list in `onDismiss`.
- `rememberSwipeToDismissState()` has `dismiss("endToStart")`, which does the same as a swipe, and `isPastThreshold`, which says that letting go now would do it.
- `colors.container` is behind the row that moves. It must not be see-through.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Shows a button for each direction |
| Enter, Space | Do the same as a swipe |

## Do and do not

do: Offer a way back, such as a [snackbar](/components/snackbar) with "Undo".
do: Offer the same action somewhere in view, too.
not: Use it in a list that also scrolls sideways.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
